'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, Plus } from 'lucide-react';

interface SiteHeaderProps {
  onReportClick?: () => void;
}

export function SiteHeader({ onReportClick }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-[700] border-b border-[#1f1f24] bg-[#0f0f10]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          <Activity className="h-5 w-5 text-[#f59e0b]" aria-hidden="true" />
          <span>Dear Gormint BD</span>
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#b4b4be]"
        >
          <Link
            href="/map"
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Pothole map
          </Link>
          <Link
            href="/reporter"
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Citizen reporter
          </Link>
          <Link
            href="/#bump-bill"
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Bump bill
          </Link>
          <Link
            href="/privacy"
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Privacy
          </Link>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          {onReportClick ? (
            <button
              type="button"
              onClick={onReportClick}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              Report pothole
            </button>
          ) : (
            <Link
              href="/map?report=1"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              Report pothole
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
