'use client';

import React, { useState } from 'react';
import { Check, Loader2, Mail, Sparkles } from 'lucide-react';
import type { IncidentCategory, Severity } from '@/lib/bangladesh-data';
import type { AuthorityEmailDraft } from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';

interface GeminiComplaintHelperProps {
  roughNote: string;
  district: string;
  roadName: string;
  severity?: Severity;
  category?: IncidentCategory;
  lat?: number;
  lng?: number;
  onApplyPolishedNote?: (summary: string) => void;
  onOpenDraft: (draft: AuthorityEmailDraft) => void;
}

interface DraftApiResponse extends AuthorityEmailDraft {
  polishedSummary: string;
  error?: string;
}

export function GeminiComplaintHelper({
  roughNote,
  district,
  roadName,
  severity,
  category,
  lat,
  lng,
  onApplyPolishedNote,
  onOpenDraft,
}: GeminiComplaintHelperProps) {
  const { locale, t } = useDearGormintData();
  const [outputLanguage, setOutputLanguage] = useState<'en' | 'bn' | 'bilingual'>(
    locale === 'bn' ? 'bn' : 'en'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DraftApiResponse | null>(null);
  const [applied, setApplied] = useState(false);

  const handleGenerate = async () => {
    setError(null);
    setApplied(false);

    if (roughNote.trim().length < 4 && roadName.trim().length < 2) {
      setError(
        locale === 'bn'
          ? 'আগে রাস্তার নাম অথবা বাংলা/বাংলিশে ছোট একটি নোট লিখুন।'
          : 'Write a short road name or rough note (Bangla, Banglish, or English) first.'
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/complaint-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roughNote,
          district,
          roadName,
          severity,
          category,
          lat,
          lng,
          outputLanguage,
        }),
      });
      const data = (await response.json()) as DraftApiResponse;
      if (!response.ok || data.error) {
        setError(data.error || 'Could not generate formal complaint email.');
        return;
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error calling AI complaint helper.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#2c2a3a] bg-[#14141b] p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-amber-300">
          <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" />
          <span>{t.reportModal.aiHelperTitle}</span>
        </div>

        <div className="inline-flex items-center rounded-md border border-[#2c2c38] bg-[#101015] p-0.5 text-[10px]">
          {(
            [
              ['en', 'EN'],
              ['bn', 'বাংলা'],
              ['bilingual', 'EN+বাং'],
            ] as const
          ).map(([langKey, label]) => (
            <button
              key={langKey}
              type="button"
              onClick={() => setOutputLanguage(langKey)}
              className={`rounded px-2 py-0.5 font-semibold transition-colors ${
                outputLanguage === langKey
                  ? 'bg-[#f59e0b] text-[#111113]'
                  : 'text-[#9a9aa2] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-1 text-[11px] text-[#9a9aa2]">{t.reportModal.aiHelperHint}</p>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#f59e0b]/45 bg-[#f59e0b]/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-[#f59e0b]/25 disabled:opacity-55 whitespace-nowrap"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {loading ? t.reportModal.aiDraftingBtn : t.reportModal.aiDraftBtn}
        </button>

        {result && (
          <>
            <button
              type="button"
              onClick={() => onOpenDraft(result)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f59e0b] px-3 py-1.5 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5" />
              {t.reportModal.aiOpenEmail} ({result.authority.shortName})
            </button>
            {onApplyPolishedNote && result.polishedSummary && (
              <button
                type="button"
                onClick={() => {
                  onApplyPolishedNote(result.polishedSummary);
                  setApplied(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[#32323d] bg-[#1e1e26] px-2.5 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap"
              >
                {applied && <Check className="h-3 w-3 text-emerald-400" />}
                {t.reportModal.aiApplyNote}
              </button>
            )}
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-2 rounded-md border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-300">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-2.5 rounded-lg border border-[#262632] bg-[#0f0f13] p-2.5 text-[11px]">
          <div className="font-semibold text-white">
            {result.authority.shortName} · {result.subject}
          </div>
          <p className="mt-1 line-clamp-3 text-[#b4b4be]">{result.polishedSummary || result.body}</p>
        </div>
      )}
    </div>
  );
}
