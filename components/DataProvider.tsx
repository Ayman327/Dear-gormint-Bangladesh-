'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestore-errors';
import {
  BANGLADESH_DISTRICTS,
  SEED_INCIDENTS,
  SEED_POTHOLES,
  type CitizenIncidentRecord,
  type IncidentCategory,
  type PotholeRecord,
  type Severity,
} from '@/lib/bangladesh-data';
import {
  resolveAuthorityForSpot,
  validateIncidentInput,
  validatePotholeInput,
} from '@/lib/bump-bill';

const LOCAL_POTHOLES_KEY = 'dgbd_local_potholes_v1';
const LOCAL_OVERRIDES_KEY = 'dgbd_local_overrides_v1';
const LOCAL_INCIDENTS_KEY = 'dgbd_local_incidents_v1';

interface LocalOverride {
  hitCountDelta: number;
  stillThereDelta: number;
  fixedDelta: number;
  status?: 'active' | 'stale' | 'fixed';
  updatedAtMs: number;
}

interface DataContextValue {
  user: User | null;
  authReady: boolean;
  potholes: PotholeRecord[];
  incidents: CitizenIncidentRecord[];
  loading: boolean;
  signingIn: boolean;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
  reportPothole: (input: {
    roadName: string;
    district: string;
    division: string;
    lat: number;
    lng: number;
    severity: Severity;
    notes?: string;
    hasPhoto: boolean;
    photoPreview?: string;
  }) => Promise<{ ok: boolean; record?: PotholeRecord; error?: string; syncedToCloud?: boolean }>;
  confirmStillThere: (potholeId: string) => Promise<{ ok: boolean; error?: string }>;
  voteFixed: (potholeId: string) => Promise<{ ok: boolean; error?: string }>;
  reportIncident: (input: {
    title: string;
    description: string;
    category: IncidentCategory;
    district: string;
    division: string;
    roadName: string;
    anonymous: boolean;
  }) => Promise<{ ok: boolean; record?: CitizenIncidentRecord; error?: string; syncedToCloud?: boolean }>;
  upvoteIncident: (incidentId: string) => Promise<{ ok: boolean; error?: string }>;
  totals: {
    totalPotholes: number;
    totalJolts: number;
    totalContributors: number;
    totalPhotos: number;
  };
}

const DataContext = createContext<DataContextValue | null>(null);

function tsToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [loading, setLoading] = useState(true);

  const [cloudPotholes, setCloudPotholes] = useState<PotholeRecord[]>([]);
  const [localPotholes, setLocalPotholes] = useState<PotholeRecord[]>([]);
  const [localOverrides, setLocalOverrides] = useState<Record<string, LocalOverride>>({});

  const [cloudIncidents, setCloudIncidents] = useState<CitizenIncidentRecord[]>([]);
  const [localIncidents, setLocalIncidents] = useState<CitizenIncidentRecord[]>([]);
  const [localIncidentVotes, setLocalIncidentVotes] = useState<Record<string, number>>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLocalPotholes(readLocalJson<PotholeRecord[]>(LOCAL_POTHOLES_KEY, []));
      setLocalOverrides(readLocalJson<Record<string, LocalOverride>>(LOCAL_OVERRIDES_KEY, {}));
      setLocalIncidents(readLocalJson<CitizenIncidentRecord[]>(LOCAL_INCIDENTS_KEY, []));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    let active = true;
    async function loadPublicData() {
      try {
        const potholesQ = query(
          collection(db, 'potholes'),
          where('isPublic', '==', true),
          limit(120)
        );
        const incidentsQ = query(
          collection(db, 'incidents'),
          where('isPublic', '==', true),
          limit(60)
        );

        const [pSnap, iSnap] = await Promise.all([getDocs(potholesQ), getDocs(incidentsQ)]);
        if (!active) return;

        const fetchedPotholes: PotholeRecord[] = pSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reporterId: String(data.reporterId || 'rider'),
            district: String(data.district || 'Dhaka'),
            division: String(data.division || 'Dhaka'),
            roadName: String(data.roadName || 'Unnamed road'),
            lat: Number(data.lat),
            lng: Number(data.lng),
            severity: (data.severity as Severity) || 'major',
            status: (data.status as 'active' | 'stale' | 'fixed') || 'active',
            authorityCode: String(data.authorityCode || 'RHD'),
            hitCount: Number(data.hitCount || 1),
            stillThereVotes: Number(data.stillThereVotes || 1),
            fixedVotes: Number(data.fixedVotes || 0),
            hasPhoto: Boolean(data.hasPhoto),
            notes: typeof data.notes === 'string' ? data.notes : undefined,
            isPublic: true,
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
            source: 'firestore',
          };
        });

        const fetchedIncidents: CitizenIncidentRecord[] = iSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reporterId: String(data.reporterId || 'citizen'),
            title: String(data.title || 'Road incident'),
            description: String(data.description || ''),
            category: (data.category as IncidentCategory) || 'crater',
            district: String(data.district || 'Dhaka'),
            division: String(data.division || 'Dhaka'),
            roadName: String(data.roadName || ''),
            anonymous: Boolean(data.anonymous),
            reporterAlias: String(data.reporterAlias || 'Anonymous Rider'),
            upvotes: Number(data.upvotes || 1),
            isPublic: true,
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
            source: 'firestore',
          };
        });

        setCloudPotholes(fetchedPotholes);
        setCloudIncidents(fetchedIncidents);
      } catch (err) {
        // Keep seed + local data working if Firestore is temporarily unreachable
        console.warn('Public Firestore load skipped:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const potholes = useMemo(() => {
    const mergedMap = new Map<string, PotholeRecord>();
    for (const p of SEED_POTHOLES) mergedMap.set(p.id, p);
    for (const p of cloudPotholes) mergedMap.set(p.id, p);
    for (const p of localPotholes) mergedMap.set(p.id, p);

    return Array.from(mergedMap.values())
      .map((p) => {
        const ov = localOverrides[p.id];
        if (!ov) return p;
        return {
          ...p,
          hitCount: p.hitCount + ov.hitCountDelta,
          stillThereVotes: p.stillThereVotes + ov.stillThereDelta,
          fixedVotes: p.fixedVotes + ov.fixedDelta,
          status: ov.status ?? p.status,
          updatedAtMs: ov.updatedAtMs || p.updatedAtMs,
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [cloudPotholes, localPotholes, localOverrides]);

  const incidents = useMemo(() => {
    const mergedMap = new Map<string, CitizenIncidentRecord>();
    for (const i of SEED_INCIDENTS) mergedMap.set(i.id, i);
    for (const i of cloudIncidents) mergedMap.set(i.id, i);
    for (const i of localIncidents) mergedMap.set(i.id, i);

    return Array.from(mergedMap.values())
      .map((item) => ({
        ...item,
        upvotes: item.upvotes + (localIncidentVotes[item.id] ?? 0),
      }))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [cloudIncidents, localIncidents, localIncidentVotes]);

  const reportPothole: DataContextValue['reportPothole'] = useCallback(
    async (input) => {
      const check = validatePotholeInput(input);
      if (!check.valid) return { ok: false, error: check.error };

      const roadName = input.roadName.trim().slice(0, 140);
      const notes = input.notes?.trim().slice(0, 400);
      const authority = resolveAuthorityForSpot(input.district, roadName, input.lat);
      const id = makeDocId('bdp');
      const now = Date.now();

      if (user && user.emailVerified) {
        const payload: Record<string, unknown> = {
          reporterId: user.uid,
          district: input.district.slice(0, 64),
          division: input.division.slice(0, 32),
          roadName,
          lat: Number(input.lat.toFixed(6)),
          lng: Number(input.lng.toFixed(6)),
          severity: input.severity,
          status: 'active',
          authorityCode: authority.code,
          hitCount: 1,
          stillThereVotes: 1,
          fixedVotes: 0,
          hasPhoto: Boolean(input.hasPhoto),
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (notes) payload.notes = notes;

        try {
          await setDoc(doc(db, 'potholes', id), payload);
          const record: PotholeRecord = {
            id,
            reporterId: user.uid,
            district: input.district,
            division: input.division,
            roadName,
            lat: Number(input.lat.toFixed(6)),
            lng: Number(input.lng.toFixed(6)),
            severity: input.severity,
            status: 'active',
            authorityCode: authority.code,
            hitCount: 1,
            stillThereVotes: 1,
            fixedVotes: 0,
            hasPhoto: Boolean(input.hasPhoto),
            photoPreview: input.photoPreview,
            notes,
            isPublic: true,
            createdAtMs: now,
            updatedAtMs: now,
            source: 'firestore',
          };
          setCloudPotholes((prev) => [record, ...prev]);
          return { ok: true, record, syncedToCloud: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `potholes/${id}`);
        }
      }

      // Guest local persistence when not signed in
      const localRecord: PotholeRecord = {
        id,
        reporterId: 'guest_rider',
        district: input.district,
        division: input.division,
        roadName,
        lat: Number(input.lat.toFixed(6)),
        lng: Number(input.lng.toFixed(6)),
        severity: input.severity,
        status: 'active',
        authorityCode: authority.code,
        hitCount: 1,
        stillThereVotes: 1,
        fixedVotes: 0,
        hasPhoto: Boolean(input.hasPhoto),
        photoPreview: input.photoPreview,
        notes,
        isPublic: true,
        createdAtMs: now,
        updatedAtMs: now,
        source: 'local',
      };
      setLocalPotholes((prev) => {
        const next = [localRecord, ...prev];
        writeLocalJson(LOCAL_POTHOLES_KEY, next);
        return next;
      });
      return { ok: true, record: localRecord, syncedToCloud: false };
    },
    [user]
  );

  const confirmStillThere = useCallback(
    async (potholeId: string) => {
      const target = potholes.find((p) => p.id === potholeId);
      if (!target || target.status === 'fixed') {
        return { ok: false, error: 'This spot is already marked fixed.' };
      }

      if (target.source === 'firestore' && user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'potholes', potholeId), {
            hitCount: target.hitCount + 1,
            stillThereVotes: target.stillThereVotes + 1,
            status: 'active',
            updatedAt: serverTimestamp(),
          });
          setCloudPotholes((prev) =>
            prev.map((p) =>
              p.id === potholeId
                ? {
                    ...p,
                    hitCount: p.hitCount + 1,
                    stillThereVotes: p.stillThereVotes + 1,
                    status: 'active',
                    updatedAtMs: Date.now(),
                  }
                : p
            )
          );
          return { ok: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `potholes/${potholeId}`);
        }
      }

      const now = Date.now();
      setLocalOverrides((prev) => {
        const cur = prev[potholeId] ?? {
          hitCountDelta: 0,
          stillThereDelta: 0,
          fixedDelta: 0,
          updatedAtMs: now,
        };
        const next: Record<string, LocalOverride> = {
          ...prev,
          [potholeId]: {
            ...cur,
            hitCountDelta: cur.hitCountDelta + 1,
            stillThereDelta: cur.stillThereDelta + 1,
            status: 'active',
            updatedAtMs: now,
          },
        };
        writeLocalJson(LOCAL_OVERRIDES_KEY, next);
        return next;
      });
      return { ok: true };
    },
    [potholes, user]
  );

  const voteFixed = useCallback(
    async (potholeId: string) => {
      const target = potholes.find((p) => p.id === potholeId);
      if (!target || target.status === 'fixed') {
        return { ok: false, error: 'Already verified as fixed.' };
      }
      const nextFixedVotes = target.fixedVotes + 1;
      const nextStatus: 'active' | 'stale' | 'fixed' =
        nextFixedVotes >= 3 ? 'fixed' : target.status;

      if (target.source === 'firestore' && user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'potholes', potholeId), {
            fixedVotes: nextFixedVotes,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
          setCloudPotholes((prev) =>
            prev.map((p) =>
              p.id === potholeId
                ? {
                    ...p,
                    fixedVotes: nextFixedVotes,
                    status: nextStatus,
                    updatedAtMs: Date.now(),
                  }
                : p
            )
          );
          return { ok: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `potholes/${potholeId}`);
        }
      }

      const now = Date.now();
      setLocalOverrides((prev) => {
        const cur = prev[potholeId] ?? {
          hitCountDelta: 0,
          stillThereDelta: 0,
          fixedDelta: 0,
          updatedAtMs: now,
        };
        const next: Record<string, LocalOverride> = {
          ...prev,
          [potholeId]: {
            ...cur,
            fixedDelta: cur.fixedDelta + 1,
            status: nextStatus,
            updatedAtMs: now,
          },
        };
        writeLocalJson(LOCAL_OVERRIDES_KEY, next);
        return next;
      });
      return { ok: true };
    },
    [potholes, user]
  );

  const reportIncident: DataContextValue['reportIncident'] = useCallback(
    async (input) => {
      const check = validateIncidentInput(input);
      if (!check.valid) return { ok: false, error: check.error };

      const id = makeDocId('bdi');
      const now = Date.now();
      const title = input.title.trim().slice(0, 120);
      const description = input.description.trim().slice(0, 600);
      const roadName = input.roadName.trim().slice(0, 140);
      const alias = input.anonymous
        ? 'Anonymous Rider'
        : (user?.displayName || 'BD Commuter').slice(0, 60);

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'incidents', id), {
            reporterId: user.uid,
            title,
            description,
            category: input.category,
            district: input.district.slice(0, 64),
            division: input.division.slice(0, 32),
            roadName,
            anonymous: input.anonymous,
            reporterAlias: alias,
            upvotes: 1,
            isPublic: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          const record: CitizenIncidentRecord = {
            id,
            reporterId: user.uid,
            title,
            description,
            category: input.category,
            district: input.district,
            division: input.division,
            roadName,
            anonymous: input.anonymous,
            reporterAlias: alias,
            upvotes: 1,
            isPublic: true,
            createdAtMs: now,
            updatedAtMs: now,
            source: 'firestore',
          };
          setCloudIncidents((prev) => [record, ...prev]);
          return { ok: true, record, syncedToCloud: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `incidents/${id}`);
        }
      }

      const localRecord: CitizenIncidentRecord = {
        id,
        reporterId: 'guest_citizen',
        title,
        description,
        category: input.category,
        district: input.district,
        division: input.division,
        roadName,
        anonymous: input.anonymous,
        reporterAlias: alias,
        upvotes: 1,
        isPublic: true,
        createdAtMs: now,
        updatedAtMs: now,
        source: 'local',
      };
      setLocalIncidents((prev) => {
        const next = [localRecord, ...prev];
        writeLocalJson(LOCAL_INCIDENTS_KEY, next);
        return next;
      });
      return { ok: true, record: localRecord, syncedToCloud: false };
    },
    [user]
  );

  const upvoteIncident = useCallback(
    async (incidentId: string) => {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target) return { ok: false, error: 'Report not found.' };

      if (target.source === 'firestore' && user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'incidents', incidentId), {
            upvotes: target.upvotes + 1,
            updatedAt: serverTimestamp(),
          });
          setCloudIncidents((prev) =>
            prev.map((i) => (i.id === incidentId ? { ...i, upvotes: i.upvotes + 1 } : i))
          );
          return { ok: true };
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `incidents/${incidentId}`);
        }
      }

      setLocalIncidentVotes((prev) => ({
        ...prev,
        [incidentId]: (prev[incidentId] ?? 0) + 1,
      }));
      return { ok: true };
    },
    [incidents, user]
  );

  const totals = useMemo(() => {
    const basePotholes = BANGLADESH_DISTRICTS.reduce((sum, d) => sum + d.basePotholes, 0);
    const baseJolts = BANGLADESH_DISTRICTS.reduce((sum, d) => sum + d.baseJolts, 0);
    const addedPotholes = potholes.filter((p) => p.source !== 'seed').length;
    const extraJolts =
      potholes.filter((p) => p.source !== 'seed').reduce((sum, p) => sum + p.hitCount, 0) +
      Object.values(localOverrides).reduce((sum, ov) => sum + ov.hitCountDelta, 0);
    const photoAdded = potholes.filter((p) => p.source !== 'seed' && p.hasPhoto).length;

    return {
      totalPotholes: basePotholes + addedPotholes,
      totalJolts: baseJolts + extraJolts,
      totalContributors: 24812 + addedPotholes,
      totalPhotos: 11420 + photoAdded,
    };
  }, [potholes, localOverrides]);

  const value = useMemo<DataContextValue>(
    () => ({
      user,
      authReady,
      potholes,
      incidents,
      loading,
      signingIn,
      signIn,
      logOut,
      reportPothole,
      confirmStillThere,
      voteFixed,
      reportIncident,
      upvoteIncident,
      totals,
    }),
    [
      user,
      authReady,
      potholes,
      incidents,
      loading,
      signingIn,
      signIn,
      logOut,
      reportPothole,
      confirmStillThere,
      voteFixed,
      reportIncident,
      upvoteIncident,
      totals,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useDearGormintData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useDearGormintData must be used inside DataProvider');
  }
  return ctx;
}
