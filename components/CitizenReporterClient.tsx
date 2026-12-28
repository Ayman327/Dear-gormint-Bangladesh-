'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUp, LogIn, Plus, ShieldCheck, X } from 'lucide-react';
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  type IncidentCategory,
} from '@/lib/bangladesh-data';
import { formatRelativeTime } from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';
import { SiteHeader } from './SiteHeader';

const SSR_SAFE_NOW_MS = Date.UTC(2026, 11, 27, 10, 5, 0);

const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  crater: 'Road Crater',
  waterlogging: 'Waterlogging',
  manhole: 'Broken Manhole',
  construction: 'Unlit Excavation',
  streetlight: 'Streetlight Out',
};

export function CitizenReporterClient() {
  const searchParams = useSearchParams();
  const { incidents, user, signIn, signingIn, reportIncident, upvoteIncident } =
    useDearGormintData();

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
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (divisionFilter !== 'all' && item.division !== divisionFilter) return false;
      return true;
    });
  }, [incidents, categoryFilter, divisionFilter]);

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
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not publish incident.');
        return;
      }
      setTitle('');
      setDescription('');
      setRoadName('');
      setComposerOpen(false);
      setNotice(
        res.syncedToCloud
          ? 'Citizen report published live to the Bangladesh feed.'
          : 'Citizen report saved locally (sign in with Google to publish live for everyone).'
      );
      setTimeout(() => setNotice(null), 4500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f10] text-[#eaeaea]">
      <SiteHeader />

      <main className="mx-auto max-w-[1040px] px-5 py-10 sm:px-6">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-5 border-b border-[#222227] pb-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#f59e0b]">
              Citizen reporter · Anonymous by default
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Bangladesh road hazard feed
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#a1a1aa]">
              Document uncovered manholes, monsoon waterlogging, unlit excavations, and dangerous
              craters across all 8 divisions so nearby commuters stay alert.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Report an incident
          </button>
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
              All hazards
            </button>
            {(Object.keys(CATEGORY_LABELS) as IncidentCategory[]).map((cat) => (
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
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by Bangladesh division"
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            className="rounded-lg border border-[#2a2a31] bg-[#16161a] px-3 py-2 text-xs font-medium text-[#e4e4e7] focus:border-[#f59e0b] focus:outline-none"
          >
            <option value="all">All 8 Divisions</option>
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
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-8 text-center text-sm text-[#9a9aa2]">
              No citizen reports in this filter yet. Be the first rider to alert commuters here.
            </div>
          ) : (
            filteredIncidents.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#24242a] bg-[#151519] p-5 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9a9aa2]">
                    <span className="font-semibold text-[#f59e0b]">
                      {CATEGORY_LABELS[item.category]}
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
                </div>

                <button
                  type="button"
                  aria-label={`Confirm report "${item.title}"`}
                  onClick={() => void upvoteIncident(item.id)}
                  className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-[#2e2e36] bg-[#1b1b21] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#f59e0b]/60 hover:text-[#fbbf24]"
                >
                  <ArrowUp className="h-4 w-4 text-[#f59e0b]" />
                  <span className="font-mono tabular-nums">{item.upvotes}</span>
                  <span>Confirm</span>
                </button>
              </article>
            ))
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
          <div className="relative w-full max-w-lg rounded-2xl border border-[#2c2c32] bg-[#18181c] p-6 text-[#eaeaea] shadow-2xl">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Close incident composer"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#2f2f36] bg-[#222228] text-[#a1a1aa] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="incident-modal-title" className="text-xl font-bold text-white">
              Report a road hazard
            </h2>
            <p className="mt-1 text-xs text-[#9a9aa2]">
              Anonymous by default. Help nearby riders avoid dangerous stretches.
            </p>

            {!user && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#2c2c34] bg-[#121215] px-3 py-2 text-xs">
                <span className="text-[#a1a1aa]">
                  Sign in with Google to publish live for all riders, or save locally below.
                </span>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signIn()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 font-semibold text-amber-300 hover:bg-amber-500/25 whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="inc-title" className="block text-xs font-medium text-[#c4c4cc]">
                  Headline <span className="text-amber-400">*</span>
                </label>
                <input
                  id="inc-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Open drainage pit right beside Farmgate bus stand"
                  className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="inc-cat" className="block text-xs font-medium text-[#c4c4cc]">
                    Hazard type
                  </label>
                  <select
                    id="inc-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                    className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white focus:border-[#f59e0b] focus:outline-none"
                  >
                    {(Object.keys(CATEGORY_LABELS) as IncidentCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="inc-dist" className="block text-xs font-medium text-[#c4c4cc]">
                    District (Zila)
                  </label>
                  <select
                    id="inc-dist"
                    value={districtName}
                    onChange={(e) => setDistrictName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white focus:border-[#f59e0b] focus:outline-none"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name} ({d.division})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="inc-road" className="block text-xs font-medium text-[#c4c4cc]">
                  Road / exact spot <span className="text-amber-400">*</span>
                </label>
                <input
                  id="inc-road"
                  type="text"
                  maxLength={140}
                  value={roadName}
                  onChange={(e) => setRoadName(e.target.value)}
                  placeholder="e.g. Mirpur-10 to Shewrapara Southbound Lane"
                  className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inc-desc" className="block text-xs font-medium text-[#c4c4cc]">
                  What should commuters know? <span className="text-amber-400">*</span>
                </label>
                <textarea
                  id="inc-desc"
                  rows={3}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe depth, lane blockage, night visibility, or flooding…"
                  className="mt-1 w-full rounded-lg border border-[#2f2f36] bg-[#111114] px-3 py-2 text-sm text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#c4c4cc]">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded border-[#3f3f48] bg-[#111114] accent-[#f59e0b]"
                />
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Post anonymously as &ldquo;Anonymous Rider&rdquo;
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
                disabled={submitting}
                className="w-full rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] disabled:opacity-60"
              >
                {submitting ? 'Publishing…' : 'Publish citizen report'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
