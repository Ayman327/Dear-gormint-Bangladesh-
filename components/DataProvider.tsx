'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInAnonymously,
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
  SEED_INCIDENTS,
  SEED_POTHOLES,
  type CitizenIncidentRecord,
  type IncidentCategory,
  type PotholeRecord,
  type Severity,
} from '@/lib/bangladesh-data';
import {
  computeSiteTotals,
  isValidFirebaseStorageUrl,
  resolveAuthorityForSpot,
  validateIncidentInput,
  validatePotholeInput,
  type SiteTotals,
} from '@/lib/bump-bill';
import { uploadPhotoToFirebaseStorage } from '@/lib/photo-upload';
import { TRANSLATIONS, type Locale, type Translations } from '@/lib/i18n';

const LOCAL_POTHOLES_KEY = 'dgbd_local_potholes_v1';
const LOCAL_OVERRIDES_KEY = 'dgbd_local_overrides_v1';
const LOCAL_INCIDENTS_KEY = 'dgbd_local_incidents_v1';
const DEMO_MODE_KEY = 'dgbd_demo_mode_v1';
const LOCALE_KEY = 'dgbd_locale_v1';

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
  isGoogleUser: boolean;
  isAnonymousUser: boolean;
  anonymousAuthUnavailable: boolean;
  demoMode: boolean;
  setDemoMode: (next: boolean) => void;
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Translations;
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
    photoBlob?: Blob;
    photoPreview?: string;
  }) => Promise<{
    ok: boolean;
    record?: PotholeRecord;
    error?: string;
    syncedToCloud?: boolean;
    photoWarning?: string;
  }>;
  confirmStillThere: (potholeId: string) => Promise<{ ok: boolean; error?: string; syncedToCloud?: boolean }>;
  voteFixed: (potholeId: string) => Promise<{ ok: boolean; error?: string; syncedToCloud?: boolean }>;
  reportIncident: (input: {
    title: string;
    description: string;
    category: IncidentCategory;
    district: string;
    division: string;
    roadName: string;
    anonymous: boolean;
    photoBlob?: Blob;
    photoPreview?: string;
  }) => Promise<{
    ok: boolean;
    record?: CitizenIncidentRecord;
    error?: string;
    syncedToCloud?: boolean;
    photoWarning?: string;
  }>;
  upvoteIncident: (incidentId: string) => Promise<{ ok: boolean; error?: string; syncedToCloud?: boolean }>;
  totals: SiteTotals;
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

function isContributorAuth(u: User | null): u is User {
  return Boolean(u && (u.isAnonymous || u.emailVerified));
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [anonymousAuthUnavailable, setAnonymousAuthUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);

  const [demoMode, setDemoModeState] = useState(false);
  const [locale, setLocaleState] = useState<Locale>('en');

  const [cloudPotholes, setCloudPotholes] = useState<PotholeRecord[]>([]);
  const [localPotholes, setLocalPotholes] = useState<PotholeRecord[]>([]);
  const [localOverrides, setLocalOverrides] = useState<Record<string, LocalOverride>>({});

  const [cloudIncidents, setCloudIncidents] = useState<CitizenIncidentRecord[]>([]);
  const [localIncidents, setLocalIncidents] = useState<CitizenIncidentRecord[]>([]);
  const [localIncidentVotes, setLocalIncidentVotes] = useState<Record<string, number>>({});

  const anonAttemptedRef = useRef(false);

  const setDemoMode = useCallback((next: boolean) => {
    setDemoModeState(next);
    writeLocalJson(DEMO_MODE_KEY, next);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    writeLocalJson(LOCALE_KEY, next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLocalPotholes(readLocalJson<PotholeRecord[]>(LOCAL_POTHOLES_KEY, []));
      setLocalOverrides(readLocalJson<Record<string, LocalOverride>>(LOCAL_OVERRIDES_KEY, {}));
      setLocalIncidents(readLocalJson<CitizenIncidentRecord[]>(LOCAL_INCIDENTS_KEY, []));
      const savedDemo = readLocalJson<boolean>(DEMO_MODE_KEY, false);
      setDemoModeState(Boolean(savedDemo));
      const savedLocale = readLocalJson<string>(LOCALE_KEY, 'en');
      if (savedLocale === 'bn' || savedLocale === 'en') {
        setLocaleState(savedLocale);
        document.documentElement.lang = savedLocale;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const ensureContributorAuth = useCallback(async (): Promise<User | null> => {
    if (isContributorAuth(auth.currentUser)) {
      return auth.currentUser;
    }
    if (anonymousAuthUnavailable) {
      return null;
    }
    try {
      const cred = await signInAnonymously(auth);
      setUser(cred.user);
      return cred.user;
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';
      if (
        code === 'auth/admin-restricted-operation' ||
        code === 'auth/operation-not-allowed' ||
        code === 'auth/configuration-not-found'
      ) {
        setAnonymousAuthUnavailable(true);
      }
      return null;
    }
  }, [anonymousAuthUnavailable]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      // Silently bootstrap an Anonymous Auth session so visitors can contribute live to Firestore
      if (!nextUser && !anonAttemptedRef.current) {
        anonAttemptedRef.current = true;
        void signInAnonymously(auth).catch((err) => {
          const code =
            err && typeof err === 'object' && 'code' in err
              ? String((err as { code?: string }).code)
              : '';
          if (
            code === 'auth/admin-restricted-operation' ||
            code === 'auth/operation-not-allowed' ||
            code === 'auth/configuration-not-found'
          ) {
            setAnonymousAuthUnavailable(true);
          }
        });
      }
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
          const rawPhotoUrl = typeof data.photoUrl === 'string' ? data.photoUrl : undefined;
          const validPhotoUrl =
            rawPhotoUrl && isValidFirebaseStorageUrl(rawPhotoUrl) ? rawPhotoUrl : undefined;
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
            hasPhoto: Boolean(data.hasPhoto || validPhotoUrl),
            photoUrl: validPhotoUrl,
            notes: typeof data.notes === 'string' ? data.notes : undefined,
            isPublic: true,
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
            source: 'firestore',
          };
        });

        const fetchedIncidents: CitizenIncidentRecord[] = iSnap.docs.map((d) => {
          const data = d.data();
          const rawPhotoUrl = typeof data.photoUrl === 'string' ? data.photoUrl : undefined;
          const validPhotoUrl =
            rawPhotoUrl && isValidFirebaseStorageUrl(rawPhotoUrl) ? rawPhotoUrl : undefined;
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
            hasPhoto: Boolean(data.hasPhoto || validPhotoUrl),
            photoUrl: validPhotoUrl,
            isPublic: true,
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
            source: 'firestore',
          };
        });

        setCloudPotholes(fetchedPotholes);
        setCloudIncidents(fetchedIncidents);
      } catch (err) {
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
    if (demoMode) {
      for (const p of SEED_POTHOLES) mergedMap.set(p.id, p);
    }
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
  }, [cloudPotholes, localPotholes, localOverrides, demoMode]);

  const incidents = useMemo(() => {
    const mergedMap = new Map<string, CitizenIncidentRecord>();
    if (demoMode) {
      for (const i of SEED_INCIDENTS) mergedMap.set(i.id, i);
    }
    for (const i of cloudIncidents) mergedMap.set(i.id, i);
    for (const i of localIncidents) mergedMap.set(i.id, i);

    return Array.from(mergedMap.values())
      .map((item) => ({
        ...item,
        upvotes: item.upvotes + (localIncidentVotes[item.id] ?? 0),
      }))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [cloudIncidents, localIncidents, localIncidentVotes, demoMode]);

  const reportPothole: DataContextValue['reportPothole'] = useCallback(
    async (input) => {
      const check = validatePotholeInput(input);
      if (!check.valid) return { ok: false, error: check.error };

      const roadName = input.roadName.trim().slice(0, 140);
      const notes = input.notes?.trim().slice(0, 400);
      const authority = resolveAuthorityForSpot(input.district, roadName, input.lat);
      const id = makeDocId('bdp');
      const now = Date.now();

      const activeUser = await ensureContributorAuth();
      let photoUrl: string | undefined;
      let photoWarning: string | undefined;

      if (activeUser && input.photoBlob) {
        const uploaded = await uploadPhotoToFirebaseStorage({
          blob: input.photoBlob,
          folder: 'potholes',
          docId: id,
          uid: activeUser.uid,
        });
        if (uploaded.photoUrl && isValidFirebaseStorageUrl(uploaded.photoUrl)) {
          photoUrl = uploaded.photoUrl;
        } else if (uploaded.error) {
          photoWarning =
            'Report saved, but cloud photo upload was unavailable (enable Firebase Storage in your Firebase Console to host photos globally).';
        }
      }

      if (activeUser) {
        const payload: Record<string, unknown> = {
          reporterId: activeUser.uid,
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
          hasPhoto: Boolean(photoUrl || input.hasPhoto),
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (notes) payload.notes = notes;
        if (photoUrl) payload.photoUrl = photoUrl;

        try {
          await setDoc(doc(db, 'potholes', id), payload);
          const record: PotholeRecord = {
            id,
            reporterId: activeUser.uid,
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
            hasPhoto: Boolean(photoUrl || input.hasPhoto),
            photoUrl,
            photoPreview: photoUrl || input.photoPreview,
            notes,
            isPublic: true,
            createdAtMs: now,
            updatedAtMs: now,
            source: 'firestore',
          };
          setCloudPotholes((prev) => [record, ...prev]);
          return { ok: true, record, syncedToCloud: true, photoWarning };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `potholes/${id}`);
        }
      }

      // Local persistence fallback if Anonymous Auth isn't enabled yet & user isn't signed in with Google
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
        hasPhoto: Boolean(input.hasPhoto || input.photoPreview),
        photoPreview: input.photoPreview,
        notes,
        isPublic: true,
        createdAtMs: now,
        updatedAtMs: now,
        source: 'local',
      };
      setLocalPotholes((prev) => {
        const next = [localRecord, ...prev];
        // Avoid filling localStorage quota with large inline data URLs
        const storable = next.map((item) => ({
          ...item,
          photoPreview:
            item.photoPreview && item.photoPreview.length > 180_000 ? undefined : item.photoPreview,
        }));
        writeLocalJson(LOCAL_POTHOLES_KEY, storable);
        return next;
      });
      return { ok: true, record: localRecord, syncedToCloud: false, photoWarning };
    },
    [ensureContributorAuth]
  );

  const confirmStillThere = useCallback(
    async (potholeId: string) => {
      const target = potholes.find((p) => p.id === potholeId);
      if (!target || target.status === 'fixed') {
        return { ok: false, error: 'This spot is already marked fixed.' };
      }

      if (target.source === 'firestore') {
        const activeUser = await ensureContributorAuth();
        if (activeUser) {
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
            return { ok: true, syncedToCloud: true };
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `potholes/${potholeId}`);
          }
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
      return { ok: true, syncedToCloud: false };
    },
    [potholes, ensureContributorAuth]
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

      if (target.source === 'firestore') {
        const activeUser = await ensureContributorAuth();
        if (activeUser) {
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
            return { ok: true, syncedToCloud: true };
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `potholes/${potholeId}`);
          }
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
      return { ok: true, syncedToCloud: false };
    },
    [potholes, ensureContributorAuth]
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

      const activeUser = await ensureContributorAuth();
      const alias =
        input.anonymous || !activeUser || activeUser.isAnonymous
          ? 'Anonymous Rider'
          : (activeUser.displayName || 'BD Commuter').slice(0, 60);

      let photoUrl: string | undefined;
      let photoWarning: string | undefined;

      if (activeUser && input.photoBlob) {
        const uploaded = await uploadPhotoToFirebaseStorage({
          blob: input.photoBlob,
          folder: 'incidents',
          docId: id,
          uid: activeUser.uid,
        });
        if (uploaded.photoUrl && isValidFirebaseStorageUrl(uploaded.photoUrl)) {
          photoUrl = uploaded.photoUrl;
        } else if (uploaded.error) {
          photoWarning =
            'Report published, but cloud photo upload was unavailable (enable Firebase Storage in your Firebase Console).';
        }
      }

      if (activeUser) {
        const payload: Record<string, unknown> = {
          reporterId: activeUser.uid,
          title,
          description,
          category: input.category,
          district: input.district.slice(0, 64),
          division: input.division.slice(0, 32),
          roadName,
          anonymous: input.anonymous || activeUser.isAnonymous,
          reporterAlias: alias,
          upvotes: 1,
          hasPhoto: Boolean(photoUrl || input.photoPreview),
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (photoUrl) payload.photoUrl = photoUrl;

        try {
          await setDoc(doc(db, 'incidents', id), payload);
          const record: CitizenIncidentRecord = {
            id,
            reporterId: activeUser.uid,
            title,
            description,
            category: input.category,
            district: input.district,
            division: input.division,
            roadName,
            anonymous: input.anonymous || activeUser.isAnonymous,
            reporterAlias: alias,
            upvotes: 1,
            hasPhoto: Boolean(photoUrl || input.photoPreview),
            photoUrl,
            photoPreview: photoUrl || input.photoPreview,
            isPublic: true,
            createdAtMs: now,
            updatedAtMs: now,
            source: 'firestore',
          };
          setCloudIncidents((prev) => [record, ...prev]);
          return { ok: true, record, syncedToCloud: true, photoWarning };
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
        hasPhoto: Boolean(input.photoPreview),
        photoPreview: input.photoPreview,
        isPublic: true,
        createdAtMs: now,
        updatedAtMs: now,
        source: 'local',
      };
      setLocalIncidents((prev) => {
        const next = [localRecord, ...prev];
        const storable = next.map((item) => ({
          ...item,
          photoPreview:
            item.photoPreview && item.photoPreview.length > 180_000 ? undefined : item.photoPreview,
        }));
        writeLocalJson(LOCAL_INCIDENTS_KEY, storable);
        return next;
      });
      return { ok: true, record: localRecord, syncedToCloud: false, photoWarning };
    },
    [ensureContributorAuth]
  );

  const upvoteIncident = useCallback(
    async (incidentId: string) => {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target) return { ok: false, error: 'Report not found.' };

      if (target.source === 'firestore') {
        const activeUser = await ensureContributorAuth();
        if (activeUser) {
          try {
            await updateDoc(doc(db, 'incidents', incidentId), {
              upvotes: target.upvotes + 1,
              updatedAt: serverTimestamp(),
            });
            setCloudIncidents((prev) =>
              prev.map((i) => (i.id === incidentId ? { ...i, upvotes: i.upvotes + 1 } : i))
            );
            return { ok: true, syncedToCloud: true };
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `incidents/${incidentId}`);
          }
        }
      }

      setLocalIncidentVotes((prev) => ({
        ...prev,
        [incidentId]: (prev[incidentId] ?? 0) + 1,
      }));
      return { ok: true, syncedToCloud: false };
    },
    [incidents, ensureContributorAuth]
  );

  const totals = useMemo(
    () =>
      computeSiteTotals({
        potholes,
        incidents,
        localOverrides,
        demoMode,
      }),
    [potholes, incidents, localOverrides, demoMode]
  );

  const isGoogleUser = Boolean(user && !user.isAnonymous);
  const isAnonymousUser = Boolean(user && user.isAnonymous);
  const t = TRANSLATIONS[locale];

  const value = useMemo<DataContextValue>(
    () => ({
      user,
      authReady,
      isGoogleUser,
      isAnonymousUser,
      anonymousAuthUnavailable,
      demoMode,
      setDemoMode,
      locale,
      setLocale,
      t,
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
      isGoogleUser,
      isAnonymousUser,
      anonymousAuthUnavailable,
      demoMode,
      setDemoMode,
      locale,
      setLocale,
      t,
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
