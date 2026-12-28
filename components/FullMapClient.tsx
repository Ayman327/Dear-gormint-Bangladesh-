'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Activity, LogIn, LogOut, Plus } from 'lucide-react';
import { formatSouthAsianNumber } from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';
import { BangladeshPotholeMap } from './BangladeshPotholeMap';

export function FullMapClient() {
  const searchParams = useSearchParams();
  const { totals, user, signIn, logOut, signingIn } = useDearGormintData();
  const [reportOpen, setReportOpen] = useState(() => searchParams.get('report') === '1');

  return (
    <div className="flex min-h-screen flex-col bg-[#0f0f10] text-[#eaeaea]">
      {/* Compact Full-Screen Map Header matching deargormint.com/map */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#222227] bg-[#0f0f10] px-4 sm:px-6">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-[#fbbf24] whitespace-nowrap shrink-0"
          >
            <Activity className="h-5 w-5 text-[#f59e0b]" aria-hidden="true" />
            <span>Dear Gormint BD</span>
          </Link>

          <div className="hidden xl:block min-w-0 border-l border-[#26262c] pl-4">
            <h1 className="text-sm font-bold leading-tight text-white">
              Bangladesh Pothole Map
            </h1>
            <p className="text-[11px] text-[#9a9aa2]">
              Every jhatka our riders feel.{' '}
              <span className="font-semibold text-[#f59e0b]">You drive like a change maker.</span>
            </p>
          </div>
        </div>

        {/* Live 4-Metric Strip */}
        <div className="hidden lg:flex items-center gap-6">
          <div className="text-center">
            <div className="font-mono text-base font-bold text-[#f59e0b] tabular-nums">
              {formatSouthAsianNumber(totals.totalPotholes)}
            </div>
            <div className="text-[10px] text-[#8a8a94]">potholes</div>
          </div>
          <div className="text-center">
            <div className="font-mono text-base font-bold text-[#f59e0b] tabular-nums">
              {formatSouthAsianNumber(totals.totalJolts)}
            </div>
            <div className="text-[10px] text-[#8a8a94]">jolts</div>
          </div>
          <div className="text-center">
            <div className="font-mono text-base font-bold text-[#f59e0b] tabular-nums">
              {formatSouthAsianNumber(totals.totalContributors)}
            </div>
            <div className="text-[10px] text-[#8a8a94]">contributors</div>
          </div>
          <div className="text-center">
            <div className="font-mono text-base font-bold text-[#f59e0b] tabular-nums">
              {formatSouthAsianNumber(totals.totalPhotos)}
            </div>
            <div className="text-[10px] text-[#8a8a94]">photos</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => void logOut()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#2f2f36] bg-[#17171b] px-3 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signIn()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#2f2f36] bg-[#17171b] px-3.5 py-1.5 text-xs font-medium text-[#d4d4d8] hover:text-white whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5 text-[#f59e0b]" />
              {signingIn ? 'Signing in…' : 'Sign in'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Report pothole
          </button>

          <Link
            href="/reporter"
            className="hidden md:inline-flex items-center rounded-full border border-[#f59e0b]/45 px-3.5 py-1.5 text-xs font-semibold text-[#fbbf24] hover:bg-[#f59e0b]/10 whitespace-nowrap"
          >
            Citizen reporter
          </Link>
        </div>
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
