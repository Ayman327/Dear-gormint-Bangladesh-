'use client';

import React, { useMemo, useState } from 'react';
import { Camera, Crosshair, LocateFixed, LogIn, MapPin, X } from 'lucide-react';
import {
  BANGLADESH_DISTRICTS,
  type PotholeRecord,
  type Severity,
} from '@/lib/bangladesh-data';
import {
  BUMP_TARIFF,
  findNearestDistrict,
  isWithinBangladeshBounds,
  resolveAuthorityForSpot,
} from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';

interface ReportPotholeModalProps {
  open: boolean;
  step: 'choose' | 'form';
  pickedCoords: { lat: number; lng: number } | null;
  onClose: () => void;
  onStartPickOnMap: () => void;
  onUseCurrentLocation: (coords: { lat: number; lng: number }) => void;
  onSubmitted: (record: PotholeRecord, syncedToCloud: boolean) => void;
}

export function ReportPotholeModal({
  open,
  step,
  pickedCoords,
  onClose,
  onStartPickOnMap,
  onUseCurrentLocation,
  onSubmitted,
}: ReportPotholeModalProps) {
  const { user, signIn, signingIn, reportPothole } = useDearGormintData();

  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const defaultDistrict = useMemo(() => {
    if (pickedCoords) return findNearestDistrict(pickedCoords.lat, pickedCoords.lng);
    return BANGLADESH_DISTRICTS[0];
  }, [pickedCoords]);

  const [districtOverride, setDistrictOverride] = useState<{
    coordsKey: string;
    name: string;
  } | null>(null);
  const coordsKey = pickedCoords ? `${pickedCoords.lat.toFixed(4)},${pickedCoords.lng.toFixed(4)}` : 'default';
  const districtName =
    districtOverride && districtOverride.coordsKey === coordsKey
      ? districtOverride.name
      : defaultDistrict.name;

  const [roadName, setRoadName] = useState('');
  const [severity, setSeverity] = useState<Severity>('severe');
  const [notes, setNotes] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const selectedDistrict =
    BANGLADESH_DISTRICTS.find((d) => d.name === districtName) || BANGLADESH_DISTRICTS[0];

  const lat = pickedCoords?.lat ?? selectedDistrict.lat;
  const lng = pickedCoords?.lng ?? selectedDistrict.lng;
  const matchedAuthority = resolveAuthorityForSpot(selectedDistrict.name, roadName || 'Main Road', lat);

  const handleLocateMe = () => {
    setGeoMessage(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage('GPS is unavailable in this browser. Pick the spot on the map instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        if (!isWithinBangladeshBounds(latitude, longitude)) {
          setGeoMessage(
            'Your device GPS is outside Bangladesh borders — defaulting to Dhaka so you can pick the exact spot.'
          );
          onUseCurrentLocation({ lat: 23.8069, lng: 90.3687 });
          return;
        }
        onUseCurrentLocation({ lat: latitude, lng: longitude });
      },
      () => {
        setLocating(false);
        setGeoMessage('Location permission denied — pick the exact road spot on the map.');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setHasPhoto(false);
      setPhotoPreview(undefined);
      return;
    }
    setHasPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await reportPothole({
        roadName,
        district: selectedDistrict.name,
        division: selectedDistrict.division,
        lat,
        lng,
        severity,
        notes,
        hasPhoto,
        photoPreview,
      });
      if (!res.ok || !res.record) {
        setError(res.error || 'Could not save report.');
        return;
      }
      setRoadName('');
      setNotes('');
      setHasPhoto(false);
      setPhotoPreview(undefined);
      onSubmitted(res.record, Boolean(res.syncedToCloud));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit pothole report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-pothole-title"
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#2c2c32] bg-[#18181c] p-6 text-[#eaeaea] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#2f2f36] bg-[#222228] text-[#a1a1aa] transition-colors hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {step === 'choose' ? (
          <div>
            <h3 id="report-pothole-title" className="text-xl font-bold text-white">
              Report a pothole
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#a1a1aa]">
              Where is it? Stand near the pothole and use your location, or pick the spot on the
              Bangladesh map.
            </p>

            {geoMessage && (
              <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {geoMessage}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#f59e0b] px-5 py-3 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] disabled:opacity-60"
              >
                <LocateFixed className="h-4 w-4" />
                {locating ? 'Locating GPS…' : 'Use my current location'}
              </button>

              <button
                type="button"
                onClick={onStartPickOnMap}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#34343c] bg-[#24242a] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d2d35]"
              >
                <MapPin className="h-4 w-4" />
                Pick on the map
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h3 id="report-pothole-title" className="text-xl font-bold text-white">
                Pin pothole details
              </h3>
              <p className="mt-1 font-mono text-xs text-[#9a9aa2]">
                {lat.toFixed(5)}, {lng.toFixed(5)} · {selectedDistrict.name} ({selectedDistrict.division})
              </p>
            </div>

            {!user && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#2d2d35] bg-[#121215] px-3 py-2.5 text-xs">
                <span className="text-[#a1a1aa]">
                  Sign in with Google to sync live across all riders, or submit below to save locally.
                </span>
                <button
                  type="button"
                  onClick={() => void signIn()}
                  disabled={signingIn}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {signingIn ? 'Signing in…' : 'Sign in'}
                </button>
              </div>
            )}

            <div>
              <label htmlFor="report-district" className="block text-xs font-medium text-[#c4c4cc]">
                District (Zila)
              </label>
              <select
                id="report-district"
                value={districtName}
                onChange={(e) => setDistrictOverride({ coordsKey, name: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white focus:border-[#f59e0b] focus:outline-none"
              >
                {BANGLADESH_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} — {d.division} Division
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-road" className="block text-xs font-medium text-[#c4c4cc]">
                Road name / nearby landmark <span className="text-amber-400">*</span>
              </label>
              <input
                id="report-road"
                type="text"
                value={roadName}
                onChange={(e) => setRoadName(e.target.value)}
                placeholder="e.g. Mirpur-10 Roundabout near Metro Pillar 268"
                maxLength={140}
                className="mt-1.5 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#c4c4cc]">
                Jolt severity (Bump Bill rate)
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['minor', 'major', 'severe'] as const).map((level) => {
                  const active = severity === level;
                  const ringColor =
                    level === 'severe'
                      ? 'border-purple-500 bg-purple-500/15 text-purple-200'
                      : level === 'major'
                        ? 'border-red-500 bg-red-500/15 text-red-200'
                        : 'border-amber-500 bg-amber-500/15 text-amber-200';
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSeverity(level)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        active
                          ? ringColor
                          : 'border-[#2c2c32] bg-[#121215] text-[#a1a1aa] hover:border-[#3f3f48]'
                      }`}
                    >
                      <div className="text-xs font-semibold capitalize">{level}</div>
                      <div className="font-mono text-[11px] opacity-85">৳{BUMP_TARIFF[level]}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="report-notes" className="block text-xs font-medium text-[#c4c4cc]">
                Field note (optional)
              </label>
              <textarea
                id="report-notes"
                rows={2}
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Depth, waterlogging, or lane hazard details…"
                className="mt-1.5 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#26262c] bg-[#121215] px-3 py-2 text-xs">
              <div className="min-w-0">
                <div className="text-[#9a9aa2]">Auto-matched authority</div>
                <div className="truncate font-semibold text-white">{matchedAuthority.name}</div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#32323a] bg-[#1e1e24] px-2.5 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap">
                <Camera className="h-3.5 w-3.5 text-amber-400" />
                {hasPhoto ? 'Photo attached' : 'Add photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFile}
                  className="sr-only"
                />
              </label>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#32323a] bg-[#222228] px-3 py-2.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap"
              >
                <Crosshair className="h-3.5 w-3.5" />
                Move pin
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] disabled:opacity-60"
              >
                {submitting ? 'Submitting…' : 'Submit pothole report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
