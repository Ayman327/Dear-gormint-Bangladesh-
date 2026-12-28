'use client';

import React, { useState } from 'react';
import { Check, Copy, Loader2, Mail, Phone, Sparkles, X } from 'lucide-react';
import type { AuthorityEmailDraft } from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';

interface AuthorityEmailModalProps {
  draft: AuthorityEmailDraft | null;
  onClose: () => void;
  contextDistrict?: string;
  contextRoadName?: string;
}

export function AuthorityEmailModal({
  draft,
  onClose,
  contextDistrict,
  contextRoadName,
}: AuthorityEmailModalProps) {
  const { locale } = useDearGormintData();
  const [copied, setCopied] = useState(false);
  const [customDraft, setCustomDraft] = useState<AuthorityEmailDraft | null>(null);
  const [aiNote, setAiNote] = useState('');
  const [aiLang, setAiLang] = useState<'en' | 'bn'>(locale === 'bn' ? 'bn' : 'en');
  const [polishing, setPolishing] = useState(false);
  const [polishError, setPolishError] = useState<string | null>(null);

  if (!draft) return null;

  const activeDraft =
    customDraft && customDraft.to === draft.to && customDraft.authority.code === draft.authority.code
      ? customDraft
      : draft;

  const handleCopy = async () => {
    const fullText = `To: ${activeDraft.to}\nCc: ${activeDraft.cc}\nSubject: ${activeDraft.subject}\n\n${activeDraft.body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleAiPolish = async () => {
    setPolishError(null);
    setPolishing(true);
    try {
      const response = await fetch('/api/complaint-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roughNote: aiNote.trim() || activeDraft.body,
          district: contextDistrict || 'Dhaka',
          roadName: contextRoadName || activeDraft.subject,
          outputLanguage: aiLang,
        }),
      });
      const data = (await response.json()) as AuthorityEmailDraft & { error?: string };
      if (!response.ok || data.error) {
        setPolishError(data.error || 'Could not polish email with Gemini.');
        return;
      }
      setCustomDraft({
        ...data,
        authority: draft.authority,
        to: draft.to,
        cc: draft.cc,
        mailtoUrl: `mailto:${encodeURIComponent(draft.to)}?cc=${encodeURIComponent(
          draft.cc
        )}&subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(data.body)}`,
      });
    } catch (err) {
      setPolishError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setPolishing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="authority-email-title"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#2b2b30] bg-[#161619] p-6 text-[#eaeaea] shadow-2xl">
        <button
          type="button"
          onClick={() => {
            setCustomDraft(null);
            setAiNote('');
            setPolishError(null);
            onClose();
          }}
          aria-label="Close complaint email dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[#2b2b30] bg-[#1f1f24] text-[#a1a1aa] transition-colors hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-medium text-[#f59e0b]">
          {locale === 'bn' ? 'সঠিক অফিসে পাঠান' : 'Send it to the right office'} ·{' '}
          {activeDraft.authority.shortName}
        </p>
        <h3 id="authority-email-title" className="mt-1 pr-10 text-xl font-bold text-white">
          {activeDraft.authority.name}
        </h3>
        <p className="mt-1 text-xs text-[#9a9aa2]">{activeDraft.authority.jurisdiction}</p>

        <div className="mt-4 space-y-2 rounded-lg border border-[#26262b] bg-[#101012] p-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <span className="font-semibold text-[#9a9aa2]">To:</span>
            <span className="font-mono text-[#eaeaea]">{activeDraft.to}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="font-semibold text-[#9a9aa2]">Cc:</span>
            <span className="font-mono text-[#eaeaea]">
              {activeDraft.cc} (Ministry of Road Transport & Bridges)
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="font-semibold text-[#9a9aa2]">Helpline:</span>
            <span className="inline-flex items-center gap-1 font-mono text-[#f59e0b]">
              <Phone className="h-3 w-3" /> {activeDraft.authority.helpline}
            </span>
          </div>
          <div className="border-t border-[#222227] pt-2">
            <span className="font-semibold text-[#9a9aa2]">Subject: </span>
            <span className="text-white">{activeDraft.subject}</span>
          </div>
        </div>

        <pre className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#26262b] bg-[#101012] p-3.5 font-mono text-xs leading-relaxed text-[#d4d4d8]">
          {activeDraft.body}
        </pre>

        {/* Optional Gemini Rewrite Bar */}
        <div className="mt-3 rounded-lg border border-[#2a2936] bg-[#121218] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" />
              {locale === 'bn'
                ? 'Gemini দিয়ে বাংলা / ইংরেজিতে পরিমার্জন করুন'
                : 'Customize with Gemini (Bangla / Banglish → Formal)'}
            </span>
            <div className="inline-flex rounded border border-[#2e2e3a] bg-[#0e0e13] p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setAiLang('en')}
                className={`rounded px-2 py-0.5 font-semibold ${
                  aiLang === 'en' ? 'bg-[#f59e0b] text-[#111113]' : 'text-[#9a9aa2]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setAiLang('bn')}
                className={`rounded px-2 py-0.5 font-semibold ${
                  aiLang === 'bn' ? 'bg-[#f59e0b] text-[#111113]' : 'text-[#9a9aa2]'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={aiNote}
              onChange={(e) => setAiNote(e.target.value)}
              placeholder={
                locale === 'bn'
                  ? 'অতিরিক্ত নোট (যেমন: স্কুলের সামনে প্রতিদিন জ্যাম ও দুর্ঘটনা)…'
                  : 'Optional note in Bangla/Banglish (e.g. school er shamne bike pore jai)…'
              }
              className="flex-1 rounded-md border border-[#2e2e38] bg-[#0d0d11] px-2.5 py-1.5 text-xs text-white placeholder-[#6b6b76] focus:border-[#f59e0b] focus:outline-none"
            />
            <button
              type="button"
              disabled={polishing}
              onClick={() => void handleAiPolish()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#f59e0b]/45 bg-[#f59e0b]/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-[#f59e0b]/25 disabled:opacity-55 whitespace-nowrap"
            >
              {polishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {polishing ? 'Polishing…' : 'Polish'}
            </button>
          </div>
          {polishError && (
            <p role="alert" className="mt-1.5 text-[11px] text-red-300">
              {polishError}
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={activeDraft.mailtoUrl}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-semibold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
          >
            <Mail className="h-4 w-4" />
            {locale === 'bn' ? 'ইমেইল অ্যাপে খুলুন' : 'Open in Email App'}
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#323238] bg-[#1e1e23] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#27272d] whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copied
              ? locale === 'bn'
                ? 'কপি হয়েছে'
                : 'Copied letter'
              : locale === 'bn'
                ? 'চিঠি কপি করুন'
                : 'Copy letter'}
          </button>
        </div>
      </div>
    </div>
  );
}
