'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Activity,
  Home,
  LogIn,
  LogOut,
  Map,
  Megaphone,
  Menu,
  Plus,
  Receipt,
  Shield,
  X,
} from 'lucide-react';
import { formatSouthAsianNumber } from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';
import { BangladeshPotholeMap } from './BangladeshPotholeMap';

export function FullMapClient() {
  const searchParams = useSearchParams();
  const {
    totals,
    isGoogleUser,
    signIn,
    logOut,
    signingIn,
    demoMode,
    setDemoMode,
    locale,
    setLocale,
    t,
  } = useDearGormintData();
  const [reportOpen, setReportOpen] = useState(() => searchParams.get('report') === '1');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#0f0f10] text-[#eaeaea]">
      {/* Compact Full-Screen Map Header */}
      <header className="relative z-[700] border-b border-[#222227] bg-[#0f0f10]">
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-[#fbbf24] whitespace-nowrap shrink-0"
            >
              <Activity className="h-5 w-5 text-[#f59e0b]" aria-hidden="true" />
              <span>{t.brand}</span>
            </Link>

            <div className="hidden xl:block min-w-0 border-l border-[#26262c] pl-4">
              <h1 className="text-sm font-bold leading-tight text-white">
                {t.map.fullMapTitle}
              </h1>
              <p className="text-[11px] text-[#9a9aa2]">
                {t.map.fullMapSubtitle}{' '}
                <span className="font-semibold text-[#f59e0b]">{t.map.fullMapHighlight}</span>
              </p>
            </div>
          </div>

          {/* Live / Demo 4-Metric Strip */}
          <div className="hidden lg:flex items-center gap-5">
            <div className="text-center">
              <div
                data-testid="map-stat-potholes"
                className="font-mono text-base font-bold text-[#f59e0b] tabular-nums"
              >
                {formatSouthAsianNumber(totals.totalPotholes)}
              </div>
              <div className="text-[10px] text-[#8a8a94]">{t.hero.statPotholes}</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-base font-bold text-[#f59e0b] tabular-nums">
                {formatSouthAsianNumber(totals.totalJolts)}
              </div>
              <div className="text-[10px] text-[#8a8a94]">{t.hero.statJolts}</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-base font-bold text-[#f59e0b] tabular-nums">
                {formatSouthAsianNumber(totals.totalContributors)}
              </div>
              <div className="text-[10px] text-[#8a8a94]">{t.hero.statContributors}</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-base font-bold text-[#f59e0b] tabular-nums">
                {formatSouthAsianNumber(totals.totalPhotos)}
              </div>
              <div className="text-[10px] text-[#8a8a94]">{t.hero.statPhotos}</div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Live / Demo Toggle */}
            <button
              type="button"
              aria-pressed={demoMode}
              onClick={() => setDemoMode(!demoMode)}
              title={demoMode ? t.mode.demoTooltip : t.mode.liveTooltip}
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                demoMode
                  ? 'border-[#f59e0b]/55 bg-[#f59e0b]/15 text-[#fbbf24]'
                  : 'border-[#2f2f36] bg-[#17171b] text-[#c4c4cc] hover:text-white'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  demoMode ? 'bg-[#f59e0b]' : 'bg-emerald-400'
                }`}
              />
              {demoMode ? t.mode.demoLabel : t.mode.liveLabel}
            </button>

            {/* EN / বাংলা Toggle */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-full border border-[#2a2a32] bg-[#16161b] p-0.5 text-[11px] font-semibold"
            >
              <button
                type="button"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
                className={`rounded-full px-2 py-1 transition-colors ${
                  locale === 'en'
                    ? 'bg-[#f59e0b] text-[#111113]'
                    : 'text-[#a1a1aa] hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                aria-pressed={locale === 'bn'}
                onClick={() => setLocale('bn')}
                className={`rounded-full px-2 py-1 transition-colors ${
                  locale === 'bn'
                    ? 'bg-[#f59e0b] text-[#111113]'
                    : 'text-[#a1a1aa] hover:text-white'
                }`}
              >
                বাংলা
              </button>
            </div>

            {isGoogleUser ? (
              <button
                type="button"
                onClick={() => void logOut()}
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#2f2f36] bg-[#17171b] px-3 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.auth.signOut}
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signIn()}
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#2f2f36] bg-[#17171b] px-3 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5 text-[#f59e0b]" />
                {signingIn ? t.auth.signingIn : t.auth.signInGoogle}
              </button>
            )}

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-3.5 py-2 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">{t.nav.reportPothole}</span>
              <span className="sm:hidden">{locale === 'bn' ? 'রিপোর্ট' : 'Report'}</span>
            </button>

            <Link
              href="/reporter"
              className="hidden xl:inline-flex items-center rounded-full border border-[#f59e0b]/45 px-3.5 py-1.5 text-xs font-semibold text-[#fbbf24] hover:bg-[#f59e0b]/10 whitespace-nowrap"
            >
              {t.nav.reporter}
            </Link>

            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.menu}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#2a2a32] bg-[#16161b] text-[#d4d4d8] hover:text-white"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer for Full-Screen Map */}
        {mobileMenuOpen && (
          <div className="border-t border-[#222229] bg-[#121216] px-4 py-3 lg:hidden">
            <nav aria-label="Map mobile navigation" className="grid grid-cols-2 gap-1.5 text-xs">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-[#191920] px-3 py-2.5 font-medium text-[#e4e4e7]"
              >
                <Home className="h-4 w-4 text-[#f59e0b]" />
                {t.nav.home}
              </Link>
              <Link
                href="/map"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-[#f59e0b]/15 px-3 py-2.5 font-semibold text-[#fbbf24]"
              >
                <Map className="h-4 w-4" />
                {t.nav.map}
              </Link>
              <Link
                href="/reporter"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-[#191920] px-3 py-2.5 font-medium text-[#e4e4e7]"
              >
                <Megaphone className="h-4 w-4 text-[#f59e0b]" />
                {t.nav.reporter}
              </Link>
              <Link
                href="/#bump-bill"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-[#191920] px-3 py-2.5 font-medium text-[#e4e4e7]"
              >
                <Receipt className="h-4 w-4 text-[#f59e0b]" />
                {t.nav.bumpBill}
              </Link>
              <Link
                href="/privacy"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-[#191920] px-3 py-2.5 font-medium text-[#e4e4e7]"
              >
                <Shield className="h-4 w-4 text-[#f59e0b]" />
                {t.nav.privacy}
              </Link>
              <button
                type="button"
                aria-pressed={demoMode}
                onClick={() => setDemoMode(!demoMode)}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 font-semibold ${
                  demoMode
                    ? 'border-[#f59e0b]/50 bg-[#f59e0b]/15 text-[#fbbf24]'
                    : 'border-[#2c2c34] bg-[#191920] text-[#c4c4cc]'
                }`}
              >
                {demoMode ? t.mode.demoLabel : t.mode.liveLabel}
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Full-Viewport Map */}
      <main className="flex-1">
        <BangladeshPotholeMap
          mode="fullscreen"
          reportOpen={reportOpen}
          onReportOpenChange={setReportOpen}
        />
      </main>
    </div>
  );
}
