'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
import { useDearGormintData } from './DataProvider';

interface SiteHeaderProps {
  onReportClick?: () => void;
  showBottomBar?: boolean;
}

export function SiteHeader({ onReportClick, showBottomBar = true }: SiteHeaderProps) {
  const pathname = usePathname();
  const {
    locale,
    setLocale,
    t,
    demoMode,
    setDemoMode,
    isGoogleUser,
    signIn,
    logOut,
    signingIn,
  } = useDearGormintData();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { href: '/', label: t.nav.home, icon: Home, match: (p: string) => p === '/' },
    { href: '/map', label: t.nav.map, icon: Map, match: (p: string) => p.startsWith('/map') },
    {
      href: '/reporter',
      label: t.nav.reporter,
      icon: Megaphone,
      match: (p: string) => p.startsWith('/reporter'),
    },
    {
      href: '/#bump-bill',
      label: t.nav.bumpBill,
      icon: Receipt,
      match: () => false,
    },
    {
      href: '/privacy',
      label: t.nav.privacy,
      icon: Shield,
      match: (p: string) => p.startsWith('/privacy'),
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-[700] border-b border-[#1f1f24] bg-[#0f0f10]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Brand wordmark */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <Activity className="h-5 w-5 text-[#f59e0b]" aria-hidden="true" />
            <span>{t.brand}</span>
          </Link>

          {/* Zone 2: Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#b4b4be]"
          >
            <Link
              href="/map"
              className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
                pathname.startsWith('/map') ? 'text-[#f59e0b]' : ''
              }`}
            >
              {t.nav.map}
            </Link>
            <Link
              href="/reporter"
              className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
                pathname.startsWith('/reporter') ? 'text-[#f59e0b]' : ''
              }`}
            >
              {t.nav.reporter}
            </Link>
            <Link
              href="/#bump-bill"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              {t.nav.bumpBill}
            </Link>
            <Link
              href="/privacy"
              className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
                pathname.startsWith('/privacy') ? 'text-[#f59e0b]' : ''
              }`}
            >
              {t.nav.privacy}
            </Link>
          </nav>

          {/* Zone 3: Language Switcher + Report CTA + Mobile Drawer Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {/* EN / বাংলা Switcher */}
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

            {onReportClick ? (
              <button
                type="button"
                onClick={onReportClick}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-3.5 py-2 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">{t.nav.reportPothole}</span>
                <span className="sm:hidden">{locale === 'bn' ? 'রিপোর্ট' : 'Report'}</span>
              </button>
            ) : (
              <Link
                href="/map?report=1"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-3.5 py-2 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">{t.nav.reportPothole}</span>
                <span className="sm:hidden">{locale === 'bn' ? 'রিপোর্ট' : 'Report'}</span>
              </Link>
            )}

            <button
              type="button"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={drawerOpen ? t.nav.closeMenu : t.nav.menu}
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#2a2a32] bg-[#16161b] text-[#d4d4d8] hover:text-white"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Navigation Drawer */}
        {drawerOpen && (
          <div
            id="mobile-nav-drawer"
            className="border-t border-[#222229] bg-[#121216] px-4 py-4 md:hidden"
          >
            <nav aria-label="Mobile menu" className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#f59e0b]/15 text-[#fbbf24]'
                        : 'text-[#d4d4d8] hover:bg-[#1b1b22] hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#222229] pt-3">
              <button
                type="button"
                aria-pressed={demoMode}
                onClick={() => setDemoMode(!demoMode)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  demoMode
                    ? 'border-[#f59e0b]/50 bg-[#f59e0b]/15 text-[#fbbf24]'
                    : 'border-[#2c2c34] bg-[#18181e] text-[#c4c4cc]'
                }`}
              >
                {demoMode ? t.mode.demoLabel : t.mode.liveLabel}
              </button>

              {isGoogleUser ? (
                <button
                  type="button"
                  onClick={() => {
                    void logOut();
                    setDrawerOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2c2c34] bg-[#18181e] px-3 py-1.5 text-xs font-medium text-[#d4d4d8]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.auth.signOut}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => {
                    void signIn();
                    setDrawerOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2c2c34] bg-[#18181e] px-3 py-1.5 text-xs font-medium text-[#d4d4d8]"
                >
                  <LogIn className="h-3.5 w-3.5 text-[#f59e0b]" />
                  {signingIn ? t.auth.signingIn : t.auth.signInGoogle}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar */}
      {showBottomBar && (
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed bottom-0 inset-x-0 z-[650] border-t border-[#222228] bg-[#0f0f10]/96 backdrop-blur-md md:hidden"
        >
          <div className="grid grid-cols-5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition-colors ${
                    active ? 'text-[#f59e0b]' : 'text-[#9a9aa2] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="truncate max-w-full px-1">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
