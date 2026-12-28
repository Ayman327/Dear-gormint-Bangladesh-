'use client';

import React, { useState } from 'react';
import { Check, Copy, Mail, Phone, X } from 'lucide-react';
import type { AuthorityEmailDraft } from '@/lib/bump-bill';

interface AuthorityEmailModalProps {
  draft: AuthorityEmailDraft | null;
  onClose: () => void;
}

export function AuthorityEmailModal({ draft, onClose }: AuthorityEmailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!draft) return null;

  const handleCopy = async () => {
    const fullText = `To: ${draft.to}\nCc: ${draft.cc}\nSubject: ${draft.subject}\n\n${draft.body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="authority-email-title"
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-xl rounded-xl border border-[#2b2b30] bg-[#161619] p-6 text-[#eaeaea] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close complaint email dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[#2b2b30] bg-[#1f1f24] text-[#a1a1aa] transition-colors hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-medium text-[#f59e0b]">
          Send it to the right office · {draft.authority.shortName}
        </p>
        <h3 id="authority-email-title" className="mt-1 pr-10 text-xl font-bold text-white">
          {draft.authority.name}
        </h3>
        <p className="mt-1 text-xs text-[#9a9aa2]">{draft.authority.jurisdiction}</p>

        <div className="mt-4 space-y-2 rounded-lg border border-[#26262b] bg-[#101012] p-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <span className="font-semibold text-[#9a9aa2]">To:</span>
            <span className="font-mono text-[#eaeaea]">{draft.to}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="font-semibold text-[#9a9aa2]">Cc:</span>
            <span className="font-mono text-[#eaeaea]">{draft.cc} (Ministry of Road Transport & Bridges)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="font-semibold text-[#9a9aa2]">Helpline:</span>
            <span className="inline-flex items-center gap-1 font-mono text-[#f59e0b]">
              <Phone className="h-3 w-3" /> {draft.authority.helpline}
            </span>
          </div>
          <div className="border-t border-[#222227] pt-2">
            <span className="font-semibold text-[#9a9aa2]">Subject: </span>
            <span className="text-white">{draft.subject}</span>
          </div>
        </div>

        <pre className="mt-3 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#26262b] bg-[#101012] p-3.5 font-mono text-xs leading-relaxed text-[#d4d4d8]">
          {draft.body}
        </pre>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={draft.mailtoUrl}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-semibold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
          >
            <Mail className="h-4 w-4" />
            Open in Email App
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#323238] bg-[#1e1e23] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#27272d] whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied letter' : 'Copy letter'}
          </button>
        </div>
      </div>
    </div>
  );
}
