'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowUp,
  Camera,
  LogIn,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  type CitizenIncidentRecord,
  type IncidentCategory,
} from '@/lib/bangladesh-data';
import {
  formatRelativeTime,
  resolveAuthorityForSpot,
  type AuthorityEmailDraft,
} from '@/lib/bump-bill';
import { compressImageToUnder500Kb } from '@/lib/photo-upload';
import { useDearGormintData } from './DataProvider';
import { SiteHeader } from './SiteHeader';
import { GeminiComplaintHelper } from './GeminiComplaintHelper';
import { AuthorityEmailModal } from './AuthorityEmailModal';

const SSR_SAFE_NOW_MS = Date.UTC(2026, 11, 27, 10, 5, 0);

function buildQuickIncidentEmail(item: CitizenIncidentRecord): AuthorityEmailDraft {
  const districtObj =
    BANGLADESH_DISTRICTS.find((d) => d.name === item.district) || BANGLADESH_DISTRICTS[0];
  const authority = resolveAuthorityForSpot(item.district, item.roadName, districtObj.lat);
  const subject = `[Road Hazard Report] ${item.title} — ${item.district}`;
  const body = [
    `Dear Respected ${authority.name},`,
    '',
    `I am forwarding a citizen road hazard report logged on Dear Gormint BD:`,
    '',
    `• Headline: ${item.title}`,
    `• Road / Spot: ${item.roadName}`,
    `• District / Division: ${item.district}, ${item.division}`,
    `• Details: ${item.description}`,
    item.photoUrl ? `• Photo Evidence: ${item.photoUrl}` : null,
    '',
    `Kindly inspect and address this hazard promptly for commuter safety.`,
    '',
    `Respectfully,`,
    `A concerned commuter (via Dear Gormint BD)`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const mailtoUrl = `mailto:${encodeURIComponent(authority.email)}?cc=${encodeURIComponent(
    authority.ccEmail
  )}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return {
    authority,
    to: authority.email,
    cc: authority.ccEmail,
    subject,
    body,
    mailtoUrl,
  };
}

export function CitizenReporterClient() {
  const searchParams = useSearchParams();
  const {
    incidents,
    isGoogleUser,
    signIn,
    signingIn,
    reportIncident,
    upvoteIncident,
    demoMode,
    setDemoMode,
    t,
    locale,
  } = useDearGormintData();

  const [nowMs, setNowMs] = useState(SSR_SAFE_NOW_MS);
  useEffect(() => {
    const timer = window.setTimeout(() => setNowMs(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const [categoryFilter, setCategoryFilter] = useState<'all' | IncidentCategory>('all');
  const [divisionFilter, setDivisionFilter] = useState<string>('all');
  const [composerOpen, setComposerOpen] = useState(() => searchParams.get('new') === '1');

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncidentCategory>('crater');
  const [districtName, setDistrictName] = useState('Dhaka');
  const [roadName, setRoadName] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [photoBlob, setPhotoBlob] = useState<Blob | undefined>(undefined);
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [photoMeta, setPhotoMeta] = useState<string | null>(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeEmailDraft, setActiveEmailDraft] = useState<AuthorityEmailDraft | null>(null);
  const [activeEmailContext, setActiveEmailContext] = useState<{
    district?: string;
    roadName?: string;
  }>({});

  const categoryLabels = t.reporter.categories;

  const filteredIncidents = useMemo(() => {
    return incidents.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (divisionFilter !== 'all' && item.division !== divisionFilter) return false;
      return true;
    });
  }, [incidents, categoryFilter, divisionFilter]);

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFormError(null);
    if (!file) {
      setPhotoBlob(undefined);
      setPhotoPreview(undefined);
      setPhotoMeta(null);
      return;
    }

    setCompressingPhoto(true);
    try {
      const compressed = await compressImageToUnder500Kb(file);
      setPhotoBlob(compressed.blob);
      setPhotoPreview(compressed.previewDataUrl);
      const kb = Math.max(1, Math.round(compressed.sizeBytes / 1024));
      const fmt = compressed.mimeType === 'image/webp' ? 'WebP' : 'JPEG';
      setPhotoMeta(`${kb} KB ${fmt}`);
    } catch (err) {
      setPhotoBlob(undefined);
      setPhotoPreview(undefined);
      setPhotoMeta(null);
      setFormError(err instanceof Error ? err.message : 'Could not process photo.');
    } finally {
      setCompressingPhoto(false);
    }
  };

  const clearPhoto = () => {
    setPhotoBlob(undefined);
    setPhotoPreview(undefined);
    setPhotoMeta(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const matchedDistrict =
      BANGLADESH_DISTRICTS.find((d) => d.name === districtName) || BANGLADESH_DISTRICTS[0];

    setSubmitting(true);
    try {
      const res = await reportIncident({
        title,
        description,
        category,
        district: matchedDistrict.name,
        division: matchedDistrict.division,
        roadName,
        anonymous,
        photoBlob,
        photoPreview,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not publish incident.');
        return;
      }
      setTitle('');
      setDescription('');
      setRoadName('');
      clearPhoto();
      setComposerOpen(false);
      setNotice(
        res.photoWarning
          ? res.photoWarning
          : res.syncedToCloud
            ? 'Citizen report published live to the Bangladesh feed.'
            : 'Citizen report saved locally (enable Anonymous Auth or sign in with Google to publish live for everyone).'
      );
      setTimeout(() => setNotice(null), 5000);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f10] pb-16 text-[#eaeaea] md:pb-0">
      <SiteHeader />

      <main className="mx-auto max-w-[1040px] px-5 py-10 sm:px-6">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-5 border-b border-[#222227] pb-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#f59e0b]">{t.reporter.eyebrow}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {t.reporter.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#a1a1aa]">{t.reporter.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={demoMode}
              onClick={() => setDemoMode(!demoMode)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                demoMode
                  ? 'border-[#f59e0b]/50 bg-[#f59e0b]/15 text-[#fbbf24]'
                  : 'border-[#2c2c34] bg-[#16161b] text-[#c4c4cc] hover:text-white'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  demoMode ? 'bg-[#f59e0b]' : 'bg-emerald-400'
                }`}
              />
              {demoMode ? t.mode.demoLabel : t.mode.liveLabel}
            </button>

            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              {t.reporter.reportBtn}
            </button>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            {notice}
          </div>
        )}

        {/* Filters */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#16161a] p-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                categoryFilter === 'all'
                  ? 'bg-[#282830] text-[#fbbf24]'
                  : 'text-[#9a9aa2] hover:text-white'
              }`}
            >
              {t.reporter.allHazards}
            </button>
            {(Object.keys(categoryLabels) as IncidentCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#282830] text-[#fbbf24]'
                    : 'text-[#9a9aa2] hover:text-white'
                }`}
              >
                {categoryLabels[cat]}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by Bangladesh division"
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            className="rounded-lg border border-[#2a2a31] bg-[#16161a] px-3 py-2 text-xs font-medium text-[#e4e4e7] focus:border-[#f59e0b] focus:outline-none"
          >
            <option value="all">{t.reporter.allDivisions}</option>
            {BANGLADESH_DIVISIONS.map((div) => (
              <option key={div} value={div}>
                {div} Division
              </option>
            ))}
          </select>
        </div>

        {/* Feed */}
        <div className="mt-6 space-y-4">
          {filteredIncidents.length === 0 ? (
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-8 text-center">
              <p className="text-sm text-[#9a9aa2]">{t.reporter.emptyFeed}</p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#111113] hover:bg-[#fbbf24]"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  {t.reporter.reportBtn}
                </button>
                {!demoMode && (
                  <button
                    type="button"
                    onClick={() => setDemoMode(true)}
                    className="rounded-full border border-[#32323c] bg-[#1c1c23] px-4 py-2 text-xs font-semibold text-[#d4d4d8] hover:text-white"
                  >
                    {t.map.turnOnDemo}
                  </button>
                )}
              </div>
            </div>
          ) : (
            filteredIncidents.map((item) => {
              const photoSrc = item.photoUrl || item.photoPreview;
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#24242a] bg-[#151519] p-5 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#9a9aa2]">
                      <span className="font-semibold text-[#f59e0b]">
                        {categoryLabels[item.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.district}, {item.division}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(item.createdAtMs, nowMs)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.reporterAlias}</span>
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold text-white">{item.title}</h2>
                    <p className="mt-1 text-xs font-medium text-[#c4c4cc]">{item.roadName}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#a8a8b2]">
                      {item.description}
                    </p>

                    {photoSrc && (
                      <div className="mt-3 max-w-md overflow-hidden rounded-lg border border-[#2a2a33] bg-[#0e0e12]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoSrc}
                          alt={`Hazard photo: ${item.title}`}
                          referrerPolicy="no-referrer"
                          className="max-h-56 w-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-row items-center gap-2 sm:flex-col sm:items-stretch">
                    <button
                      type="button"
                      aria-label={`Confirm report "${item.title}"`}
                      onClick={() => void upvoteIncident(item.id)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2e2e36] bg-[#1b1b21] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#f59e0b]/60 hover:text-[#fbbf24] whitespace-nowrap"
                    >
                      <ArrowUp className="h-4 w-4 text-[#f59e0b]" />
                      <span className="font-mono tabular-nums">{item.upvotes}</span>
                      <span>{t.reporter.confirmBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveEmailContext({
                          district: item.district,
                          roadName: item.roadName,
                        });
                        setActiveEmailDraft(buildQuickIncidentEmail(item));
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2c2a3a] bg-[#16161e] px-3 py-2 text-xs font-semibold text-amber-300 transition-colors hover:border-[#f59e0b]/50 hover:text-amber-200 whitespace-nowrap"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {t.reporter.draftAiEmail}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>

      {/* New Incident Modal */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="incident-modal-title"
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#2c2c32] bg-[#18181c] p-6 text-[#eaeaea] shadow-2xl">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Close incident composer"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#2f2f36] bg-[#222228] text-[#a1a1aa] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="incident-modal-title" className="text-xl font-bold text-white">
              {t.reporter.modalTitle}
            </h2>
            <p className="mt-1 text-xs text-[#9a9aa2]">{t.reporter.modalSubtitle}</p>

            {!isGoogleUser && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#26322b] bg-[#111714] px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-200/90">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  {t.reportModal.anonymousNote}
                </span>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signIn()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-300 hover:bg-amber-500/25 whitespace-nowrap"
                >
                  <LogIn className="h-3 w-3" />
                  {t.auth.signInGoogle}
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="inc-title" className="block text-xs font-medium text-[#c4c4cc]">
                  {t.reporter.headlineLabel} <span className="text-amber-400">*</span>
                </label>
                <input
                  id="inc-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.reporter.headlinePlaceholder}
                  className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="inc-cat" className="block text-xs font-medium text-[#c4c4cc]">
                    {t.reporter.hazardTypeLabel}
                  </label>
                  <select
                    id="inc-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                    className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white focus:border-[#f59e0b] focus:outline-none"
                  >
                    {(Object.keys(categoryLabels) as IncidentCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {categoryLabels[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="inc-dist" className="block text-xs font-medium text-[#c4c4cc]">
                    {t.reporter.districtLabel}
                  </label>
                  <select
                    id="inc-dist"
                    value={districtName}
                    onChange={(e) => setDistrictName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white focus:border-[#f59e0b] focus:outline-none"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.name}>
                        {locale === 'bn' ? `${d.bnName} (${d.name})` : `${d.name} (${d.division})`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="inc-road" className="block text-xs font-medium text-[#c4c4cc]">
                  {t.reporter.roadLabel} <span className="text-amber-400">*</span>
                </label>
                <input
                  id="inc-road"
                  type="text"
                  maxLength={140}
                  value={roadName}
                  onChange={(e) => setRoadName(e.target.value)}
                  placeholder={t.reporter.roadPlaceholder}
                  className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inc-desc" className="block text-xs font-medium text-[#c4c4cc]">
                  {t.reporter.detailsLabel} <span className="text-amber-400">*</span>
                </label>
                <textarea
                  id="inc-desc"
                  rows={3}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.reporter.detailsPlaceholder}
                  className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              {/* Gemini AI Formal Complaint Helper */}
              <GeminiComplaintHelper
                roughNote={description || title}
                district={districtName}
                roadName={roadName}
                category={category}
                onApplyPolishedNote={(summary) => setDescription(summary.slice(0, 600))}
                onOpenDraft={(draft) => {
                  setActiveEmailContext({ district: districtName, roadName });
                  setActiveEmailDraft(draft);
                }}
              />

              {/* Photo Attachment (<500KB) */}
              <div className="space-y-2 rounded-lg border border-[#26262c] bg-[#121215] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#9a9aa2]">
                    {photoMeta ? `${t.reporter.photoAttached} (${photoMeta})` : t.reporter.attachPhoto}
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#32323a] bg-[#1e1e24] px-2.5 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap">
                    <Camera className="h-3.5 w-3.5 text-amber-400" />
                    {compressingPhoto ? t.reportModal.compressingPhoto : t.reportModal.addPhoto}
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
                      alt="Selected hazard preview"
                      className="h-36 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearPhoto}
                      aria-label="Remove incident photo"
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-semibold text-white hover:bg-black"
                    >
                      <Trash2 className="h-3 w-3 text-red-400" />
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#c4c4cc]">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded border-[#3f3f48] bg-[#111114] accent-[#f59e0b]"
                />
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                {t.reporter.anonymousCheckbox}
              </label>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || compressingPhoto}
                className="w-full rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] disabled:opacity-60"
              >
                {submitting ? t.reporter.publishingBtn : t.reporter.publishBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      <AuthorityEmailModal
        draft={activeEmailDraft}
        onClose={() => setActiveEmailDraft(null)}
        contextDistrict={activeEmailContext.district}
        contextRoadName={activeEmailContext.roadName}
      />
    </div>
  );
}
