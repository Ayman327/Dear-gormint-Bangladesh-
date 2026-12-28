'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Mail, Plus, RotateCcw } from 'lucide-react';
import { SAMPLE_RIDE_PRESETS } from '@/lib/bangladesh-data';
import {
  BUMP_TARIFF,
  calculateBumpBill,
  draftRideComplaintEmail,
  formatBdt,
  generateReportCode,
  type AuthorityEmailDraft,
} from '@/lib/bump-bill';
import { AuthorityEmailModal } from './AuthorityEmailModal';
import { useDearGormintData } from './DataProvider';

export function BumpBillShowcase() {
  const { t } = useDearGormintData();
  const [presetId, setPresetId] = useState(SAMPLE_RIDE_PRESETS[0].id);
  const preset = useMemo(
    () => SAMPLE_RIDE_PRESETS.find((p) => p.id === presetId) ?? SAMPLE_RIDE_PRESETS[0],
    [presetId]
  );

  const [minor, setMinor] = useState(preset.minor);
  const [major, setMajor] = useState(preset.major);
  const [severe, setSevere] = useState(preset.severe);
  const [emailDraft, setEmailDraft] = useState<AuthorityEmailDraft | null>(null);

  const selectPreset = (nextId: string) => {
    const found = SAMPLE_RIDE_PRESETS.find((p) => p.id === nextId);
    if (!found) return;
    setPresetId(nextId);
    setMinor(found.minor);
    setMajor(found.major);
    setSevere(found.severe);
  };

  const bill = useMemo(
    () => calculateBumpBill({ minor, major, severe }),
    [minor, major, severe]
  );

  const reportCode = useMemo(
    () => generateReportCode(Date.UTC(2026, 11, 27, 10, 0, 0) + bill.totalBdt),
    [bill.totalBdt]
  );

  const handleDraftInvoice = () => {
    setEmailDraft(
      draftRideComplaintEmail({
        routeLabel: `${preset.label} (${preset.roadSummary})`,
        district: preset.district,
        distanceKm: preset.distanceKm,
        bill,
        reportCode,
      })
    );
  };

  return (
    <section
      id="bump-bill"
      className="mx-auto max-w-[1140px] px-5 py-16 sm:px-6 lg:py-24"
    >
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left: Editorial claim, metrics, interactive Bangladesh route & jolt tester */}
        <div>
          <h2
            className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            {t.bumpBill.headlineLine1}
            <br />
            {t.bumpBill.headlinePrefix}
            <span className="text-[#f59e0b]">{t.bumpBill.headlineAccent}</span>
          </h2>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#a8a8b2]">
            {t.bumpBill.description}
          </p>

          {/* 3-stat ride highlight matching deargormint.com */}
          <div className="mt-8 flex flex-wrap items-baseline gap-x-10 gap-y-4">
            <div>
              <div className="font-mono text-2xl font-bold text-[#f59e0b] tabular-nums sm:text-3xl">
                {preset.distanceKm.toFixed(1)} km
              </div>
              <div className="mt-0.5 text-xs text-[#8a8a94]">{t.bumpBill.oneOfficeRide}</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#f59e0b] tabular-nums sm:text-3xl">
                {bill.totalJolts}
              </div>
              <div className="mt-0.5 text-xs text-[#8a8a94]">{t.bumpBill.jolts}</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold text-[#f59e0b] tabular-nums sm:text-3xl">
                {formatBdt(bill.totalBdt)}
              </div>
              <div className="mt-0.5 text-xs text-[#8a8a94]">{t.bumpBill.billed}</div>
            </div>
          </div>

          {/* Interactive Bangladesh Route Presets */}
          <div className="mt-8">
            <div className="text-xs font-medium text-[#8a8a94]">{t.bumpBill.tryRoute}</div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {SAMPLE_RIDE_PRESETS.map((item) => {
                const active = item.id === presetId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectPreset(item.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#fbbf24]'
                        : 'border-[#27272e] bg-[#16161a] text-[#a1a1aa] hover:border-[#3c3c46] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Jolt Simulator Controls */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMinor((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-[#18181d] px-3 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/15 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> Minor (৳{BUMP_TARIFF.minor})
            </button>
            <button
              type="button"
              onClick={() => setMajor((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-[#18181d] px-3 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/15 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> Major (৳{BUMP_TARIFF.major})
            </button>
            <button
              type="button"
              onClick={() => setSevere((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-purple-500/35 bg-[#18181d] px-3 py-2 text-xs font-semibold text-purple-300 transition-colors hover:bg-purple-500/15 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> Severe (৳{BUMP_TARIFF.severe})
            </button>
            <button
              type="button"
              onClick={() => {
                setMinor(0);
                setMajor(0);
                setSevere(0);
              }}
              aria-label="Reset ride jolts"
              className="inline-flex items-center gap-1 rounded-lg border border-[#2a2a32] bg-[#16161a] px-3 py-2 text-xs font-medium text-[#9a9aa2] transition-colors hover:text-white whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          {/* Action Row */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDraftInvoice}
              className="inline-flex items-center gap-2 rounded-full bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
            >
              <Mail className="h-4 w-4" />
              {t.bumpBill.draftInvoice}
            </button>
            <Link
              href="/map"
              className="inline-flex items-center rounded-full border border-[#f59e0b]/45 px-5 py-2.5 text-sm font-semibold text-[#fbbf24] transition-colors hover:bg-[#f59e0b]/10 whitespace-nowrap"
            >
              {t.bumpBill.openMap}
            </Link>
          </div>
        </div>

        {/* Right: Crisp white receipt phone card (signature deargormint.com visual anchor) */}
        <div className="flex justify-center lg:justify-end">
          <div className="w-full max-w-[330px] rounded-[28px] border-[6px] border-[#1f1f24] bg-white p-6 text-[#18181b] shadow-2xl">
            <div className="text-xs font-medium text-[#71717a]">{t.bumpBill.cardHeader}</div>
            <div className="mt-1 text-base font-bold text-[#18181b]">{t.bumpBill.cardTitle}</div>

            <motion.div
              key={bill.totalBdt}
              initial={{ opacity: 0.7, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="mt-2 font-mono text-4xl font-extrabold tracking-tight text-[#111113] tabular-nums"
            >
              {formatBdt(bill.totalBdt)}
            </motion.div>

            <div className="mt-1 text-xs text-[#71717a]">
              {preset.distanceKm.toFixed(1)} km · {bill.totalJolts} {t.bumpBill.jolts} · {preset.district}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-[#71717a]">{preset.label}</div>

            <div className="mt-5 divide-y divide-[#ececef] border-t border-[#ececef] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-purple-700">
                  {t.map.severe} ({bill.severeCount})
                </span>
                <span className="font-mono font-semibold text-[#18181b] tabular-nums">
                  {formatBdt(bill.severeTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-red-600">
                  {t.map.major} ({bill.majorCount})
                </span>
                <span className="font-mono font-semibold text-[#18181b] tabular-nums">
                  {formatBdt(bill.majorTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="font-medium text-amber-700">
                  {t.map.minor} ({bill.minorCount})
                </span>
                <span className="font-mono font-semibold text-[#18181b] tabular-nums">
                  {formatBdt(bill.minorTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#3f3f46]">{t.bumpBill.surcharge}</span>
                <span className="font-mono font-semibold text-[#18181b] tabular-nums">
                  {formatBdt(bill.surchargeAmount)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#d4d4d8] pt-3 font-mono text-[11px] text-[#71717a]">
              <span>ID: {reportCode}</span>
              <span>{t.bumpBill.satireReceipt}</span>
            </div>
          </div>
        </div>
      </div>

      <AuthorityEmailModal
        draft={emailDraft}
        onClose={() => setEmailDraft(null)}
        contextDistrict={preset.district}
        contextRoadName={preset.label}
      />
    </section>
  );
}
