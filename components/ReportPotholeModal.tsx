'use client';

import React, { useMemo, useState } from 'react';
import { Camera, Crosshair, LocateFixed, LogIn, MapPin, ShieldCheck, Trash2, X } from 'lucide-react';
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
  type AuthorityEmailDraft,
} from '@/lib/bump-bill';
import { compressImageToUnder500Kb } from '@/lib/photo-upload';
import { useDearGormintData } from './DataProvider';
import { GeminiComplaintHelper } from './GeminiComplaintHelper';
import { AuthorityEmailModal } from './AuthorityEmailModal';

interface ReportPotholeModalProps {
  open: boolean;
  step: 'choose' | 'form';
  pickedCoords: { lat: number; lng: number } | null;
  onClose: () => void;
  onStartPickOnMap: () => void;
  onUseCurrentLocation: (coords: { lat: number; lng: number }) => void;
  onSubmitted: (record: PotholeRecord, syncedToCloud: boolean, photoWarning?: string) => void;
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
  const { isGoogleUser, signIn, signingIn, reportPothole, t, locale } = useDearGormintData();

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
  const coordsKey = pickedCoords
    ? `${pickedCoords.lat.toFixed(4)},${pickedCoords.lng.toFixed(4)}`
    : 'default';
  const districtName =
    districtOverride && districtOverride.coordsKey === coordsKey
      ? districtOverride.name
      : defaultDistrict.name;

  const [roadName, setRoadName] = useState('');
  const [severity, setSeverity] = useState<Severity>('severe');
  const [notes, setNotes] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [photoBlob, setPhotoBlob] = useState<Blob | undefined>(undefined);
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [photoMeta, setPhotoMeta] = useState<string | null>(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiEmailDraft, setAiEmailDraft] = useState<AuthorityEmailDraft | null>(null);

  if (!open) return null;

  const selectedDistrict =
    BANGLADESH_DISTRICTS.find((d) => d.name === districtName) || BANGLADESH_DISTRICTS[0];

  const lat = pickedCoords?.lat ?? selectedDistrict.lat;
  const lng = pickedCoords?.lng ?? selectedDistrict.lng;
  const matchedAuthority = resolveAuthorityForSpot(
    selectedDistrict.name,
    roadName || 'Main Road',
    lat
  );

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

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) {
      setHasPhoto(false);
      setPhotoBlob(undefined);
      setPhotoPreview(undefined);
      setPhotoMeta(null);
      return;
    }

    setCompressingPhoto(true);
    try {
      const compressed = await compressImageToUnder500Kb(file);
      setHasPhoto(true);
      setPhotoBlob(compressed.blob);
      setPhotoPreview(compressed.previewDataUrl);
      const kb = Math.max(1, Math.round(compressed.sizeBytes / 1024));
      const fmt = compressed.mimeType === 'image/webp' ? 'WebP' : 'JPEG';
      setPhotoMeta(`${kb} KB ${fmt}`);
    } catch (err) {
      setHasPhoto(false);
      setPhotoBlob(undefined);
      setPhotoPreview(undefined);
      setPhotoMeta(null);
      setError(err instanceof Error ? err.message : 'Could not process selected photo.');
    } finally {
      setCompressingPhoto(false);
    }
  };

  const clearPhoto = () => {
    setHasPhoto(false);
    setPhotoBlob(undefined);
    setPhotoPreview(undefined);
    setPhotoMeta(null);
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
        photoBlob,
        photoPreview,
      });
      if (!res.ok || !res.record) {
        setError(res.error || 'Could not save report.');
        return;
      }
      setRoadName('');
      setNotes('');
      clearPhoto();
      onSubmitted(res.record, Boolean(res.syncedToCloud), res.photoWarning);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit pothole report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-pothole-title"
        className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      >
        <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#2c2c32] bg-[#18181c] p-6 text-[#eaeaea] shadow-2xl">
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
                {t.reportModal.chooseTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#a1a1aa]">
                {t.reportModal.chooseSubtitle}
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
                  {locating ? t.reportModal.locatingGps : t.reportModal.useGps}
                </button>

                <button
                  type="button"
                  onClick={onStartPickOnMap}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#34343c] bg-[#24242a] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d2d35]"
                >
                  <MapPin className="h-4 w-4" />
                  {t.reportModal.pickOnMap}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h3 id="report-pothole-title" className="text-xl font-bold text-white">
                  {t.reportModal.formTitle}
                </h3>
                <p className="mt-1 font-mono text-xs text-[#9a9aa2]">
                  {lat.toFixed(5)}, {lng.toFixed(5)} · {selectedDistrict.name} ({selectedDistrict.division})
                </p>
              </div>

              {!isGoogleUser && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[#26322b] bg-[#111714] px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-emerald-200/90">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    {t.reportModal.anonymousNote}
                  </span>
                  <button
                    type="button"
                    onClick={() => void signIn()}
                    disabled={signingIn}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
                  >
                    <LogIn className="h-3 w-3" />
                    {signingIn ? t.auth.signingIn : t.auth.signInGoogle}
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="report-district" className="block text-xs font-medium text-[#c4c4cc]">
                  {t.reportModal.districtLabel}
                </label>
                <select
                  id="report-district"
                  value={districtName}
                  onChange={(e) => setDistrictOverride({ coordsKey, name: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white focus:border-[#f59e0b] focus:outline-none"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {locale === 'bn' ? `${d.bnName} (${d.name})` : `${d.name} — ${d.division} Division`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-road" className="block text-xs font-medium text-[#c4c4cc]">
                  {t.reportModal.roadLabel} <span className="text-amber-400">*</span>
                </label>
                <input
                  id="report-road"
                  type="text"
                  value={roadName}
                  onChange={(e) => setRoadName(e.target.value)}
                  placeholder={t.reportModal.roadPlaceholder}
                  maxLength={140}
                  className="mt-1.5 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#c4c4cc]">
                  {t.reportModal.severityLabel}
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
                    const label =
                      level === 'severe'
                        ? t.map.severe
                        : level === 'major'
                          ? t.map.major
                          : t.map.minor;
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
                        <div className="text-xs font-semibold">{label}</div>
                        <div className="font-mono text-[11px] opacity-85">৳{BUMP_TARIFF[level]}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="report-notes" className="block text-xs font-medium text-[#c4c4cc]">
                  {t.reportModal.notesLabel}
                </label>
                <textarea
                  id="report-notes"
                  rows={2}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.reportModal.notesPlaceholder}
                  className="mt-1.5 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              {/* Gemini AI Formal Complaint Helper */}
              <GeminiComplaintHelper
                roughNote={notes}
                district={selectedDistrict.name}
                roadName={roadName}
                severity={severity}
                lat={lat}
                lng={lng}
                onApplyPolishedNote={(summary) => setNotes(summary.slice(0, 400))}
                onOpenDraft={(draft) => setAiEmailDraft(draft)}
              />

              {/* Authority Match + Photo Upload (<500KB Compressed) */}
              <div className="space-y-2 rounded-lg border border-[#26262c] bg-[#121215] p-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[#9a9aa2]">{t.reportModal.authorityLabel}</div>
                    <div className="truncate font-semibold text-white">{matchedAuthority.name}</div>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#32323a] bg-[#1e1e24] px-2.5 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap">
                    <Camera className="h-3.5 w-3.5 text-amber-400" />
                    {compressingPhoto
                      ? t.reportModal.compressingPhoto
                      : hasPhoto
                        ? `${t.reportModal.photoAttached}${photoMeta ? ` (${photoMeta})` : ''}`
                        : t.reportModal.addPhoto}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePhotoFile(e)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {photoPreview && (
                  <div className="relative overflow-hidden rounded-lg border border-[#2b2b34] bg-[#0c0c0f]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoPreview}
                      alt="Selected pothole preview"
                      className="h-36 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearPhoto}
                      aria-label="Remove attached photo"
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-semibold text-white hover:bg-black"
                    >
                      <Trash2 className="h-3 w-3 text-red-400" />
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
                >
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
                  {t.reportModal.movePin}
                </button>
                <button
                  type="submit"
                  disabled={submitting || compressingPhoto}
                  className="flex-1 rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] disabled:opacity-60"
                >
                  {submitting ? t.reportModal.submittingBtn : t.reportModal.submitBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <AuthorityEmailModal
        draft={aiEmailDraft}
        onClose={() => setAiEmailDraft(null)}
        contextDistrict={selectedDistrict.name}
        contextRoadName={roadName}
      />
    </>
  );
}
