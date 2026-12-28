'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  Code2,
  ExternalLink,
  Mail,
  MapPin,
  Plus,
  Video,
} from 'lucide-react';
import { ROAD_AUTHORITIES } from '@/lib/bangladesh-data';
import { BUMP_TARIFF, formatSouthAsianNumber } from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';
import { SiteHeader } from './SiteHeader';
import { BangladeshPotholeMap } from './BangladeshPotholeMap';
import { BumpBillShowcase } from './BumpBillShowcase';

const FAQ_ITEMS = [
  {
    q: 'What is Dear Gormint BD (Dear Government Bangladesh)?',
    a: 'Dear Gormint BD is a satirical open-source civic map and bump-bill tool for Bangladesh roads. Riders pin potholes across all 64 districts, calculate a humorous BDT bump bill for every jolt, and draft real repair emails to DNCC, DSCC, RHD, LGED, and every City Corporation.',
  },
  {
    q: 'How do I report a pothole online?',
    a: 'Tap "+ Report pothole" anywhere on the page or on the full-screen map. Either use your current GPS location or drop a pin directly on the road, choose Minor, Major, or Severe severity, add a road name or landmark, and submit.',
  },
  {
    q: 'Who fixes the pothole in Bangladesh?',
    a: 'Every spot automatically maps to the responsible office: Roads and Highways Department (RHD) for National Highways (N1–N8), DNCC or DSCC for North and South Dhaka wards, the respective City Corporation for Chattogram, Gazipur, Narayanganj, Sylhet, Rajshahi, Khulna, Barishal, Rangpur, Mymensingh, and Cumilla, or LGED for district and upazila roads — with the Ministry of Road Transport and Bridges copied.',
  },
  {
    q: 'How does the map know when a road is fixed?',
    a: 'Riders passing a marked spot can tap "Still there" to keep it active or "Fixed" to confirm repairs. After 3 community "Fixed" confirmations, the spot turns green. Spots unreported for 7+ days turn gray so riders know to re-verify.',
  },
  {
    q: 'Who made the original Dear Gormint idea?',
    a: 'The original concept of billing the government for every pothole jolt was created by Bengaluru engineer Pankaj Tanwar (@the2ndfloorguy) and expanded into an open-source map by the Dear Gormint community. Dear Gormint BD adapts that open-source civic spirit for Bangladesh roads.',
  },
  {
    q: 'Is Dear Gormint BD connected to the government?',
    a: 'No. Dear Gormint BD is an independent, satirical community web app and is not affiliated with, endorsed by, or operated by any government office. BDT bump-bill amounts are humorous estimates, not legal claims.',
  },
];

const TICKER_ITEMS = [
  'Jhatka detected · ৳50 added',
  'Severe crater on Mirpur-10 · ৳200 added',
  'Lower back filed a complaint with DNCC',
  'Bad-stretch surcharge ৳250 on N3 Highway',
  'Dear Gormint BD, please fix the road',
  'Agrabad Access Road · ৳200 added',
];

export function HomePageClient() {
  const { totals, demoMode, setDemoMode, t } = useDearGormintData();
  const [reportOpen, setReportOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const openReportFlow = () => {
    setReportOpen(true);
    const mapEl = document.getElementById('map');
    if (mapEl) {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f10] pb-16 text-[#eaeaea] md:pb-0">
      <SiteHeader onReportClick={openReportFlow} />

      <main>
        {/* Hero & Citizen Reporter Promo Section */}
        <section className="mx-auto max-w-[1140px] px-5 pt-8 pb-6 sm:px-6">
          {/* Citizen Reporter Banner matching deargormint.com */}
          <div className="max-w-[560px]">
            <Link
              href="/reporter"
              className="group flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#8b5cf6] via-[#f59e0b] to-[#fb7185] px-5 py-3.5 text-white shadow-lg transition-transform duration-150 hover:scale-[1.01]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/25">
                  <Video className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-snug text-white">
                    {t.hero.reporterBannerTitle}
                  </div>
                  <div className="truncate text-xs text-white/90">
                    {t.hero.reporterBannerSubtitle}
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <div className="mt-2.5 flex flex-wrap items-center gap-5 px-1 text-xs font-semibold text-[#f59e0b]">
              <Link href="/reporter?new=1" className="hover:text-[#fbbf24] hover:underline">
                {t.hero.reportIncidentLink}
              </Link>
              <Link href="/reporter" className="hover:text-[#fbbf24] hover:underline">
                {t.hero.browseReportsLink}
              </Link>
            </div>
          </div>

          {/* Primary Hero Row */}
          <div className="mt-6 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#f59e0b]">{t.hero.eyebrow}</p>
              <h1
                className="mt-1.5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                {t.hero.headlinePrefix}
                <span className="text-[#f59e0b]">{t.hero.headlineAccent}</span>
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#a8a8b2]">
                {t.hero.subheadline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={openReportFlow}
                className="inline-flex items-center gap-2 rounded-full bg-[#f59e0b] px-6 py-3 text-sm font-bold text-[#111113] shadow-lg transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                {t.hero.ctaReport}
              </button>
              <Link
                href="/map"
                className="inline-flex items-center gap-2 rounded-full border border-[#2f2f36] bg-[#18181c] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#23232a] whitespace-nowrap"
              >
                <MapPin className="h-4 w-4 text-[#f59e0b]" />
                {t.hero.ctaFullMap}
              </Link>
            </div>
          </div>

          {/* Live / Demo National Stats Strip */}
          <div className="mt-9 flex flex-wrap items-end justify-between gap-6 border-t border-[#1e1e23] pt-6">
            <div className="flex flex-wrap items-baseline gap-x-8 gap-y-4">
              <div>
                <div
                  data-testid="stat-total-potholes"
                  className="font-mono text-2xl font-bold text-[#f59e0b] tabular-nums sm:text-3xl"
                >
                  {formatSouthAsianNumber(totals.totalPotholes)}
                </div>
                <div className="mt-0.5 text-xs text-[#9a9aa2]">{t.hero.statPotholes}</div>
              </div>
              <div>
                <div
                  data-testid="stat-total-jolts"
                  className="font-mono text-2xl font-bold text-[#f59e0b] tabular-nums sm:text-3xl"
                >
                  {formatSouthAsianNumber(totals.totalJolts)}
                </div>
                <div className="mt-0.5 text-xs text-[#9a9aa2]">{t.hero.statJolts}</div>
              </div>
              <div>
                <div
                  data-testid="stat-total-contributors"
                  className="font-mono text-2xl font-bold text-[#f59e0b] tabular-nums sm:text-3xl"
                >
                  {formatSouthAsianNumber(totals.totalContributors)}
                </div>
                <div className="mt-0.5 text-xs text-[#9a9aa2]">{t.hero.statContributors}</div>
              </div>
              <div>
                <div
                  data-testid="stat-total-photos"
                  className="font-mono text-2xl font-bold text-[#f59e0b] tabular-nums sm:text-3xl"
                >
                  {formatSouthAsianNumber(totals.totalPhotos)}
                </div>
                <div className="mt-0.5 text-xs text-[#9a9aa2]">{t.hero.statPhotos}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Clearly Labeled Live vs Demo Mode Toggle */}
              <div
                role="group"
                aria-label="Stats data mode"
                className="inline-flex items-center rounded-full border border-[#2a2a32] bg-[#15151a] p-0.5 text-xs font-semibold"
              >
                <button
                  type="button"
                  data-testid="toggle-live-mode"
                  aria-pressed={!demoMode}
                  title={t.mode.liveTooltip}
                  onClick={() => setDemoMode(false)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors whitespace-nowrap ${
                    !demoMode
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-[#9a9aa2] hover:text-white'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {t.mode.liveLabel}
                </button>
                <button
                  type="button"
                  data-testid="toggle-demo-mode"
                  aria-pressed={demoMode}
                  title={t.mode.demoTooltip}
                  onClick={() => setDemoMode(true)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors whitespace-nowrap ${
                    demoMode
                      ? 'bg-[#f59e0b] text-[#111113]'
                      : 'text-[#9a9aa2] hover:text-white'
                  }`}
                >
                  {t.mode.demoLabel}
                </button>
              </div>

              <Link
                href="/map"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#f59e0b] transition-colors hover:text-[#fbbf24] whitespace-nowrap"
              >
                {t.hero.openFullMap}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Live Embedded Bangladesh Map */}
          <div id="map" className="mt-5">
            <BangladeshPotholeMap
              mode="embedded"
              reportOpen={reportOpen}
              onReportOpenChange={setReportOpen}
            />
          </div>
        </section>

        {/* Signature Marquee Ticker Tape */}
        <div
          aria-hidden="true"
          className="mt-6 overflow-hidden border-y border-[#1f1f24] bg-[#131316] py-3"
        >
          <div className="animate-dgbd-marquee flex items-center gap-6 text-xs font-medium text-[#9a9aa2]">
            {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <span key={i} className="inline-flex items-center gap-6 whitespace-nowrap">
                <span>{item}</span>
                <span className="text-[#f59e0b]">·</span>
              </span>
            ))}
          </div>
        </div>

        {/* Interactive Bump Bill Showcase (mirrors deargormint.com receipt section) */}
        <BumpBillShowcase />

        {/* Built in the Open */}
        <section className="mx-auto max-w-[1140px] px-5 py-10 sm:px-6">
          <div className="rounded-2xl border border-[#232328] bg-[#141417] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-white">Built in the open for Bangladesh</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a1a1aa]">
              Inspired by the open-source Dear Gormint project, this Bangladesh edition maps every
              division, all 64 districts, and real road-authority contacts in the open. Fork it,
              add local ward emails, or contribute improvements.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <Link
                href="/map"
                className="group rounded-xl border border-[#27272e] bg-[#19191e] p-5 transition-colors hover:border-[#f59e0b]/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-sm font-bold text-white">
                    <Code2 className="h-4 w-4 text-[#f59e0b]" />
                    dear-gormint-bd-map
                  </span>
                  <ExternalLink className="h-4 w-4 text-[#71717a] group-hover:text-[#f59e0b]" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9a9aa2]">
                  Live 64-district Leaflet pothole map, donut severity clustering, community
                  fixed/still-there verification, and Firestore real-time storage.
                </p>
              </Link>

              <Link
                href="/reporter"
                className="group rounded-xl border border-[#27272e] bg-[#19191e] p-5 transition-colors hover:border-[#f59e0b]/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-sm font-bold text-white">
                    <Mail className="h-4 w-4 text-[#f59e0b]" />
                    bd-road-authorities & reporter
                  </span>
                  <ExternalLink className="h-4 w-4 text-[#71717a] group-hover:text-[#f59e0b]" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9a9aa2]">
                  Automated routing to DNCC, DSCC, RHD, LGED, CCC, GCC, NCC, SCC, RCC, KCC, BCC,
                  RpCC, MCC, and CoCC — plus anonymous Citizen Reporter.
                </p>
              </Link>
            </div>
          </div>
        </section>

        {/* How the map works */}
        <section className="mx-auto max-w-[1140px] px-5 py-12 sm:px-6">
          <div className="border-b border-[#222227] pb-4">
            <h2 className="text-2xl font-bold text-white">How the map works</h2>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#a8a8b2]">
            Every commuter is a road inspector. Riders pin craters across Dhaka, Chattogram,
            Gazipur, Sylhet, Khulna, Rajshahi, Rangpur, Barishal, and Mymensingh anonymously.
            Together they form a live map of Bangladesh&apos;s potholes: how often each spot hurts
            riders, when it was last reported, and which office must fix it.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-5">
              <h3 className="text-base font-bold text-white">Send it to the right office</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9a9aa2]">
                One tap drafts an email to the authority maintaining that stretch: RHD for National
                Highways (N1–N8), DNCC/DSCC or your City Corporation for urban wards, and LGED for
                upazila roads — with MoRTB copied.
              </p>
            </div>
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-5">
              <h3 className="text-base font-bold text-white">Mark it with evidence</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9a9aa2]">
                Hit a crater on Mirpur-10 or Agrabad? Tap &ldquo;Report a pothole&rdquo; right here,
                drop the pin on the exact lane, attach a photo, and it shows up on the map with
                your coordinates.
              </p>
            </div>
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-5">
              <h3 className="text-base font-bold text-white">Fixed? Tell us</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9a9aa2]">
                Spots not reported for 7 days turn gray. Commuters confirm &ldquo;Still there&rdquo;
                or &ldquo;Fixed&rdquo; — 3 fixed votes turn a spot green so the map stays honest.
              </p>
            </div>
          </div>
        </section>

        {/* Manifesto + How it works (4-step grid) */}
        <section className="mx-auto max-w-[1140px] px-5 py-10 sm:px-6">
          <p className="text-base font-semibold text-white">
            Bangladesh&apos;s roads. My lower back says thanks.
          </p>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#a1a1aa]">
            Dear Gormint BD is a satirical ride tracker and civic pothole map for anyone commuting
            on broken streets. Count every pothole jolt (<span className="text-white">jhatka</span>)
            into a running BDT bump bill, then send a real, polite repair request to the authority
            in charge.
          </p>

          <div className="mt-10 border-b border-[#222227] pb-4">
            <h2 className="text-2xl font-bold text-white">How it works</h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-5">
              <h3 className="text-sm font-bold text-white">01. Pin or simulate</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9a9aa2]">
                Drop a pin using GPS or click directly on any road across Bangladesh&apos;s 64
                districts.
              </p>
            </div>
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-5">
              <h3 className="text-sm font-bold text-white">02. Rate the jolt</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9a9aa2]">
                Classify every road crater as Minor (৳10), Major (৳50), or Severe (৳200).
              </p>
            </div>
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-5">
              <h3 className="text-sm font-bold text-white">03. Match the office</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9a9aa2]">
                Auto-detects DNCC, DSCC, RHD, LGED, or your local City Corporation from the pin.
              </p>
            </div>
            <div className="rounded-xl border border-[#24242a] bg-[#151519] p-5">
              <h3 className="text-sm font-bold text-white">04. Send the bill</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#9a9aa2]">
                One tap opens a pre-filled complaint email with Google Maps coordinates and total
                bump bill.
              </p>
            </div>
          </div>
        </section>

        {/* Official BDT Bump Bill Tariff Table */}
        <section className="mx-auto max-w-[1140px] px-5 py-10 sm:px-6">
          <div className="border-b border-[#222227] pb-4">
            <h2 className="text-2xl font-bold text-white">The bump bill (BDT)</h2>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full max-w-2xl text-left text-sm">
              <tbody className="divide-y divide-[#1e1e23]">
                <tr>
                  <td className="py-3 font-medium text-[#d4d4d8]">Minor impact</td>
                  <td className="py-3 font-mono font-semibold text-white tabular-nums">
                    ৳{BUMP_TARIFF.minor}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 font-medium text-[#d4d4d8]">Major impact</td>
                  <td className="py-3 font-mono font-semibold text-white tabular-nums">
                    ৳{BUMP_TARIFF.major}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 font-medium text-[#d4d4d8]">Severe impact</td>
                  <td className="py-3 font-mono font-semibold text-white tabular-nums">
                    ৳{BUMP_TARIFF.severe}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 font-medium text-[#d4d4d8]">Bad-stretch surcharge</td>
                  <td className="py-3 text-[#d4d4d8]">
                    <span className="font-mono font-semibold text-white tabular-nums">
                      ৳{BUMP_TARIFF.badStretchSurcharge}
                    </span>{' '}
                    when a ride has major or severe impacts
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-[#9a9aa2]">
            Every ride gets an itemised invoice and unique DGBD report ID you can copy or email
            straight to the road authority.
          </p>
        </section>

        {/* Bangladesh Road Authorities Directory */}
        <section className="mx-auto max-w-[1140px] px-5 py-10 sm:px-6">
          <div className="border-b border-[#222227] pb-4">
            <h2 className="text-2xl font-bold text-white">Bangladesh road authorities directory</h2>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.values(ROAD_AUTHORITIES)
              .slice(0, 9)
              .map((auth) => (
                <div
                  key={auth.code}
                  className="rounded-xl border border-[#222228] bg-[#141418] p-4"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{auth.name}</h3>
                    <span className="font-mono text-xs text-[#f59e0b]">{auth.shortName}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9a9aa2]">
                    {auth.jurisdiction}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#1f1f25] pt-2.5 font-mono text-[11px] text-[#b4b4be]">
                    <span className="truncate">{auth.email}</span>
                    <span className="shrink-0 text-[#f59e0b]">{auth.helpline}</span>
                  </div>
                </div>
              ))}
          </div>
        </section>

        {/* Credits */}
        <section id="credits" className="mx-auto max-w-[1140px] px-5 py-10 sm:px-6">
          <div className="border-b border-[#222227] pb-4">
            <h2 className="text-2xl font-bold text-white">Credits</h2>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#a8a8b2]">
            The original idea of billing the government for every pothole jolt comes from Pankaj
            Tanwar (<span className="text-white">@the2ndfloorguy</span>) and the open-source{' '}
            <span className="text-white">Dear Gormint</span> community. Dear Gormint BD brings the
            same open civic map, bump-bill invoice, and authority complaint workflow to Bangladesh
            riders across all 8 divisions and 64 districts.
          </p>
        </section>

        {/* FAQ Accordion */}
        <section className="mx-auto max-w-[1140px] px-5 py-10 sm:px-6">
          <div className="border-b border-[#222227] pb-4">
            <h2 className="text-2xl font-bold text-white">
              Dear Government BD &amp; Dear Gormint: FAQ
            </h2>
          </div>
          <div className="mt-5 divide-y divide-[#1f1f24] rounded-xl border border-[#232329] bg-[#141417]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white transition-colors hover:bg-[#19191f]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#9a9aa2] transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#f59e0b]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm leading-relaxed text-[#a1a1aa]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Ride Safely Disclaimer */}
        <section className="mx-auto max-w-[1140px] px-5 py-10 sm:px-6">
          <div className="border-b border-[#222227] pb-4">
            <h2 className="text-2xl font-bold text-white">Ride safely</h2>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#9a9aa2]">
            Mount your phone securely, use a vibration-dampening mount, and only handle your phone
            when parked off the road. Disclaimer: Dear Gormint BD (Dear Government Bangladesh) is
            satire and is not affiliated with, endorsed by, or connected to any government office.
            BDT bump-bill amounts are humorous estimates, not real legal claims.
          </p>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="mt-8 border-t border-[#1e1e23] bg-[#0c0c0d]">
        <div className="mx-auto flex max-w-[1140px] flex-col gap-3 px-5 py-8 text-xs text-[#8a8a94] sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-semibold text-[#d4d4d8]">Dear Gormint BD</span>
            <span aria-hidden="true">·</span>
            <Link href="/map" className="hover:text-white">
              Bangladesh Pothole Map
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/reporter" className="hover:text-white">
              Citizen Reporter
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/privacy" className="hover:text-white">
              Privacy Policy
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms" className="hover:text-white">
              Terms of Use
            </Link>
          </div>
          <p className="text-[#6f6f78]">
            Open-source civic project for Bangladesh riders · Inspired by &ldquo;Dear Gormint&rdquo;
            by Pankaj Tanwar (@the2ndfloorguy) and the open-source community.
          </p>
        </div>
      </footer>
    </div>
  );
}
