'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  CheckCircle2,
  Crosshair,
  LocateFixed,
  Mail,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  ROAD_AUTHORITIES,
  type PotholeRecord,
} from '@/lib/bangladesh-data';
import {
  BUMP_TARIFF,
  aggregateDistrictStats,
  draftAuthorityEmail,
  formatBdt,
  formatRelativeTime,
  formatSouthAsianNumber,
  isWithinBangladeshBounds,
  type AuthorityEmailDraft,
  type DistrictClusterSummary,
} from '@/lib/bump-bill';
import { useDearGormintData } from './DataProvider';
import { ReportPotholeModal } from './ReportPotholeModal';
import { AuthorityEmailModal } from './AuthorityEmailModal';

const PotholeMapCanvas = dynamic(() => import('./PotholeMapCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#141417] text-sm text-[#9a9aa2]">
      Loading Bangladesh Pothole Map…
    </div>
  ),
});

interface BangladeshPotholeMapProps {
  mode: 'embedded' | 'fullscreen';
  reportOpen?: boolean;
  onReportOpenChange?: (open: boolean) => void;
}

const SSR_SAFE_NOW_MS = Date.UTC(2026, 11, 27, 10, 5, 0);

const SSR_SAFE_NOW_MS = Date.UTC(2026, 11, 27, 10, 5, 0);

export function BangladeshPotholeMap({
  mode,
  reportOpen,
  onReportOpenChange,
}: BangladeshPotholeMapProps) {
  const { potholes, confirmStillThere, voteFixed } = useDearGormintData();
  const [nowMs, setNowMs] = useState(SSR_SAFE_NOW_MS);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setNowMs(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [nowMs, setNowMs] = useState(SSR_SAFE_NOW_MS);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setNowMs(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const [withPhotosOnly, setWithPhotosOnly] = useState(false);
  const [includeOlderSpots, setIncludeOlderSpots] = useState(false);
  const [satellite, setSatellite] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('');
  const [mapZoom, setMapZoom] = useState(7);
  const [activeDistrictFilter, setActiveDistrictFilter] = useState<string | null>(null);
  const [spotTab, setSpotTab] = useState<'latest' | 'most' | 'verify'>('latest');

  const [flyTarget, setFlyTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  const [selectedPotholeId, setSelectedPotholeId] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState<AuthorityEmailDraft | null>(null);

  // Report flow state
  const [internalReportOpen, setInternalReportOpen] = useState(false);
  const [reportStep, setReportStep] = useState<'choose' | 'form'>('choose');
  const [pickingLocation, setPickingLocation] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const reportModalOpen = reportOpen !== undefined ? reportOpen : internalReportOpen;
  const setReportModalOpen = (next: boolean) => {
    if (onReportOpenChange) {
      onReportOpenChange(next);
    } else {
      setInternalReportOpen(next);
    }
  };

  const filteredPotholes = useMemo(() => {
    return potholes.filter((p) => {
      if (withPhotosOnly && !p.hasPhoto) return false;
      if (!includeOlderSpots && p.status === 'fixed') return false;
      return true;
    });
  }, [potholes, withPhotosOnly, includeOlderSpots]);

  const clusters = useMemo(() => aggregateDistrictStats(filteredPotholes), [filteredPotholes]);

  const districtsByDivision = useMemo(() => {
    return BANGLADESH_DIVISIONS.map((div) => ({
      division: div,
      districts: BANGLADESH_DISTRICTS.filter((d) => d.division === div).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
  }, []);

  const filteredClusters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clusters.filter((c) => {
      if (selectedDivision && c.division !== selectedDivision) return false;
      if (!q) return true;
      return (
        c.district.toLowerCase().includes(q) ||
        c.division.toLowerCase().includes(q) ||
        c.bnName.includes(q)
      );
    });
  }, [clusters, searchQuery, selectedDivision]);

  const zoomedSpots = useMemo(() => {
    const list = filteredPotholes.filter((p) => {
      if (activeDistrictFilter && p.district !== activeDistrictFilter) return false;
      if (spotTab === 'verify') return p.status === 'stale' || p.fixedVotes > 0;
      return true;
    });
    if (spotTab === 'most') {
      return [...list].sort((a, b) => b.hitCount - a.hitCount);
    }
    return [...list].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [filteredPotholes, activeDistrictFilter, spotTab]);

  const selectedPothole = useMemo(
    () => potholes.find((p) => p.id === selectedPotholeId) ?? null,
    [potholes, selectedPotholeId]
  );

  const flyToDistrict = (districtName: string) => {
    const d = BANGLADESH_DISTRICTS.find((item) => item.name === districtName);
    if (!d) return;
    setActiveDistrictFilter(d.name);
    setMapZoom(12);
    setFlyTarget({ lat: d.lat, lng: d.lng, zoom: 12, nonce: Date.now() });
  };

  const handleResetView = () => {
    setActiveDistrictFilter(null);
    setSelectedPotholeId(null);
    setSelectedDivision('');
    setSearchQuery('');
    setMapZoom(7);
    setFlyTarget({ lat: 23.685, lng: 90.3563, zoom: 7, nonce: Date.now() });
  };

  const handleClusterClick = (cluster: DistrictClusterSummary) => {
    flyToDistrict(cluster.district);
  };

  const handleLocateSidebar = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      flyToDistrict('Dhaka');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (isWithinBangladeshBounds(latitude, longitude)) {
          setMapZoom(13);
          setFlyTarget({ lat: latitude, lng: longitude, zoom: 13, nonce: Date.now() });
        } else {
          flyToDistrict('Dhaka');
        }
      },
      () => flyToDistrict('Dhaka'),
      { timeout: 5000 }
    );
  };

  const handleConfirmStillThere = async (id: string) => {
    const res = await confirmStillThere(id);
    if (res.ok) {
      setStatusBanner('Confirmed still there (+1 jolt added to this spot).');
      setTimeout(() => setStatusBanner(null), 3500);
    }
  };

  const handleVoteFixed = async (id: string) => {
    const res = await voteFixed(id);
    if (res.ok) {
      setStatusBanner('Repair verification logged (3 confirmations mark a spot Fixed).');
      setTimeout(() => setStatusBanner(null), 3500);
    }
  };

  const showIndividualSidebar = mapZoom >= 10 || Boolean(activeDistrictFilter);

  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-[1fr_360px] overflow-hidden border border-[#242429] bg-[#111114] ${
        mode === 'embedded' ? 'h-[640px] rounded-xl' : 'h-[calc(100vh-64px)] min-h-[600px]'
      }`}
    >
      {/* Left: Interactive Leaflet Map */}
      <div className="relative h-[380px] lg:h-full w-full overflow-hidden">
        <PotholeMapCanvas
          clusters={filteredClusters}
          potholes={filteredPotholes}
          selectedPotholeId={selectedPotholeId}
          satellite={satellite}
          pickingLocation={pickingLocation}
          pickedCoords={pickedCoords}
          flyTarget={flyTarget}
          onZoomChange={(z) => setMapZoom(z)}
          onClusterClick={handleClusterClick}
          onPotholeClick={(spot) => {
            setSelectedPotholeId(spot.id);
            setFlyTarget({ lat: spot.lat, lng: spot.lng, zoom: Math.max(mapZoom, 13), nonce: Date.now() });
          }}
          onPickCoords={(coords) => {
            setPickedCoords(coords);
            setPickingLocation(false);
            setReportStep('form');
            setReportModalOpen(true);
          }}
        />

        {/* Top-left Filter Buttons (mirrors deargormint.com) */}
        <div
          role="group"
          aria-label="Filter potholes"
          className="pointer-events-auto absolute left-14 top-3 z-[450] flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={withPhotosOnly}
            onClick={() => setWithPhotosOnly((v) => !v)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-md transition-colors whitespace-nowrap ${
              withPhotosOnly
                ? 'bg-[#f59e0b] text-[#111113]'
                : 'bg-white/95 text-[#18181b] hover:bg-white'
            }`}
          >
            With photos
          </button>
          <button
            type="button"
            aria-pressed={includeOlderSpots}
            onClick={() => setIncludeOlderSpots((v) => !v)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-md transition-colors whitespace-nowrap ${
              includeOlderSpots
                ? 'bg-[#f59e0b] text-[#111113]'
                : 'bg-white/95 text-[#18181b] hover:bg-white'
            }`}
          >
            Include older spots
          </button>
        </div>

        {/* Top-right Satellite toggle */}
        <button
          type="button"
          aria-pressed={satellite}
          onClick={() => setSatellite((s) => !s)}
          className={`absolute right-3 top-3 z-[450] rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-md transition-colors whitespace-nowrap ${
            satellite
              ? 'bg-[#111114] text-amber-400 ring-1 ring-amber-400/50'
              : 'bg-white/95 text-[#18181b] hover:bg-white'
          }`}
        >
          {satellite ? 'Street map' : 'Satellite'}
        </button>

        {/* Location pick instruction bar */}
        {pickingLocation && (
          <div className="absolute left-1/2 top-14 z-[500] flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-400/50 bg-[#141418]/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-xl">
            <Crosshair className="h-4 w-4 text-amber-400" />
            <span>Click anywhere on the Bangladesh map to drop the pothole pin</span>
            <button
              type="button"
              onClick={() => setPickingLocation(false)}
              className="rounded-full bg-[#27272f] px-2.5 py-0.5 text-[11px] text-white hover:bg-[#34343f]"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Toast / feedback banner */}
        {statusBanner && (
          <div
            role="status"
            className="absolute left-1/2 top-14 z-[500] -translate-x-1/2 rounded-full border border-emerald-500/40 bg-[#121815]/95 px-4 py-2 text-xs font-medium text-emerald-200 shadow-xl"
          >
            {statusBanner}
          </div>
        )}

        {/* Bottom-left Report Button on embedded map (mirrors deargormint.com) */}
        {mode === 'embedded' && (
          <button
            type="button"
            onClick={() => {
              setReportStep('choose');
              setPickingLocation(false);
              setReportModalOpen(true);
            }}
            className="absolute bottom-8 left-3 z-[450] inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#111113] shadow-lg transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Report a pothole
          </button>
        )}

        {/* Selected Pothole Detail Card Overlay */}
        {selectedPothole && (
          <div className="absolute bottom-6 right-3 z-[500] w-[min(360px,calc(100%-24px))] rounded-xl border border-[#2f2f38] bg-[#141418]/96 p-4 text-[#eaeaea] shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`font-semibold capitalize ${
                      selectedPothole.status === 'fixed'
                        ? 'text-emerald-400'
                        : selectedPothole.severity === 'severe'
                          ? 'text-purple-400'
                          : selectedPothole.severity === 'major'
                            ? 'text-red-400'
                            : 'text-amber-400'
                    }`}
                  >
                    {selectedPothole.status === 'fixed'
                      ? 'Fixed'
                      : `${selectedPothole.severity} pothole`}
                  </span>
                  <span aria-hidden="true" className="text-[#52525b]">
                    ·
                  </span>
                  <span className="font-mono text-[#f59e0b] tabular-nums">
                    {selectedPothole.hitCount}× jolts
                  </span>
                  <span aria-hidden="true" className="text-[#52525b]">
                    ·
                  </span>
                  <span className="font-mono text-[#a1a1aa] tabular-nums">
                    {formatBdt(selectedPothole.hitCount * BUMP_TARIFF[selectedPothole.severity])}
                  </span>
                </div>
                <h4 className="mt-1 text-sm font-bold text-white">{selectedPothole.roadName}</h4>
                <p className="text-xs text-[#9a9aa2]">
                  {selectedPothole.district}, {selectedPothole.division} ·{' '}
                  {formatRelativeTime(selectedPothole.updatedAtMs, nowMs)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close pothole details"
                onClick={() => setSelectedPotholeId(null)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#2d2d35] bg-[#1e1e24] text-[#9a9aa2] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {selectedPothole.notes && (
              <p className="mt-2.5 text-xs leading-relaxed text-[#d4d4d8]">
                {selectedPothole.notes}
              </p>
            )}

            <div className="mt-3 rounded-lg border border-[#25252c] bg-[#0f0f12] px-3 py-2 text-xs">
              <div className="text-[11px] text-[#8a8a94]">Responsible road authority</div>
              <div className="font-semibold text-white">
                {(ROAD_AUTHORITIES[selectedPothole.authorityCode] || ROAD_AUTHORITIES.RHD).name}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEmailDraft(draftAuthorityEmail(selectedPothole))}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#f59e0b] px-3 py-2 text-xs font-bold text-[#111113] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
              >
                <Mail className="h-3.5 w-3.5" />
                Draft authority email
              </button>
              <button
                type="button"
                disabled={selectedPothole.status === 'fixed'}
                onClick={() => void handleConfirmStillThere(selectedPothole.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#32323b] bg-[#1f1f26] px-2.5 py-2 text-xs font-medium text-white hover:bg-[#2a2a33] disabled:opacity-45 whitespace-nowrap"
              >
                <ThumbsUp className="h-3.5 w-3.5 text-amber-400" />
                Still there ({selectedPothole.stillThereVotes})
              </button>
              <button
                type="button"
                disabled={selectedPothole.status === 'fixed'}
                onClick={() => void handleVoteFixed(selectedPothole.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#32323b] bg-[#1f1f26] px-2.5 py-2 text-xs font-medium text-emerald-300 hover:bg-[#2a2a33] disabled:opacity-45 whitespace-nowrap"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Fixed ({selectedPothole.fixedVotes}/3)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Sidebar: Search, 64 Districts Browser, Severity Legend, Live Leaderboard / Spot List */}
      <aside
        aria-label="Bangladesh pothole directory"
        className="flex h-full flex-col overflow-hidden border-t border-[#242429] bg-[#121215] lg:border-l lg:border-t-0"
      >
        <div className="space-y-3 border-b border-[#222227] p-4">
          {/* Search + Locate */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
              <input
                type="text"
                aria-label="Search any city or district in Bangladesh"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any city or district…"
                className="w-full rounded-lg border border-[#2a2a31] bg-[#19191e] py-2 pl-9 pr-3 text-sm text-white placeholder-[#71717a] focus:border-[#f59e0b] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleLocateSidebar}
              aria-label="Center map on my location"
              title="Center map on my location"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#2a2a31] bg-[#19191e] text-[#f59e0b] transition-colors hover:bg-[#24242b]"
            >
              <LocateFixed className="h-4 w-4" />
            </button>
          </div>

          {/* 8 Divisions / 64 Districts Dropdown */}
          <select
            aria-label="Browse all 64 districts by division"
            value={activeDistrictFilter || ''}
            onChange={(e) => {
              const val = e.target.value;
              if (!val) {
                handleResetView();
              } else {
                flyToDistrict(val);
              }
            }}
            className="w-full rounded-lg border border-[#2a2a31] bg-[#19191e] px-3 py-2 text-sm text-[#e4e4e7] focus:border-[#f59e0b] focus:outline-none"
          >
            <option value="">Browse all 64 districts by division…</option>
            {districtsByDivision.map((group) => (
              <optgroup
                key={group.division}
                label={`${group.division} Division (${group.districts.length})`}
              >
                {group.districts.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} ({d.bnName})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          {/* Severity Legend */}
          <div className="space-y-1.5 pt-0.5 text-xs text-[#a1a1aa]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-purple-500 bg-[#141417]" />
                Severe
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-red-500 bg-[#141417]" />
                Major
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-amber-500 bg-[#141417]" />
                Minor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-zinc-500 bg-[#141417]" />
                Not reported 7+ days
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-500 bg-[#141417]" />
                Fixed
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#7c7c86]">
              Numbers are potholes in that district; the ring shows severity. Tap one to zoom in.
              Spots with 3 fixed confirmations turn green.
            </p>
          </div>
        </div>

        {/* Scrollable Leaderboard OR Zoomed Individual Spot List */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {!showIndividualSidebar ? (
            <>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">Areas with most potholes</h2>
                {selectedDivision && (
                  <button
                    type="button"
                    onClick={() => setSelectedDivision('')}
                    className="text-xs text-amber-400 hover:underline"
                  >
                    Clear filter
                  </button>
                )}
              </div>
              <ul className="divide-y divide-[#1f1f24]">
                {filteredClusters.slice(0, 25).map((area, idx) => (
                  <li key={area.district}>
                    <button
                      type="button"
                      onClick={() => flyToDistrict(area.district)}
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-[#19191f] rounded-md px-1.5"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="w-5 shrink-0 font-mono text-xs text-[#71717a] tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#f4f4f5]">
                            {area.district}
                          </div>
                          <div className="truncate text-xs text-[#8a8a94]">
                            {area.division} · latest {formatRelativeTime(area.latestUpdatedMs, nowMs)}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-[#f59e0b] tabular-nums">
                        {formatSouthAsianNumber(area.totalPotholes)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  {activeDistrictFilter ? `${activeDistrictFilter} spots` : 'Visible spots'}
                </span>
                <button
                  type="button"
                  onClick={handleResetView}
                  className="inline-flex items-center gap-1 text-xs text-amber-400 hover:underline whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  All Bangladesh
                </button>
              </div>

              <div className="mb-3 flex items-center gap-1 rounded-lg bg-[#19191e] p-1">
                {(
                  [
                    ['latest', 'Latest'],
                    ['most', 'Most reported'],
                    ['verify', 'Verify these'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSpotTab(key)}
                    className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      spotTab === key
                        ? 'bg-[#2a2a33] text-amber-300'
                        : 'text-[#9a9aa2] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {zoomedSpots.length === 0 ? (
                <div className="rounded-lg border border-[#24242b] bg-[#16161a] p-4 text-center text-xs text-[#9a9aa2]">
                  No spots logged in this filter yet.
                  <button
                    type="button"
                    onClick={() => {
                      setReportStep('choose');
                      setReportModalOpen(true);
                    }}
                    className="mt-2 block w-full rounded-md bg-[#f59e0b] py-1.5 font-semibold text-[#111113]"
                  >
                    + Report first pothole here
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#1f1f24]">
                  {zoomedSpots.map((spot) => {
                    const ringColor =
                      spot.status === 'fixed'
                        ? 'border-emerald-500'
                        : spot.status === 'stale'
                          ? 'border-zinc-500'
                          : spot.severity === 'severe'
                            ? 'border-purple-500'
                            : spot.severity === 'major'
                              ? 'border-red-500'
                              : 'border-amber-500';
                    return (
                      <li key={spot.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPotholeId(spot.id);
                            setFlyTarget({
                              lat: spot.lat,
                              lng: spot.lng,
                              zoom: 14,
                              nonce: Date.now(),
                            });
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-md px-2 py-2.5 text-left transition-colors hover:bg-[#19191f] ${
                            selectedPotholeId === spot.id ? 'bg-[#1d1d24]' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full border-2 bg-[#141417] ${ringColor}`}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-white">
                                {spot.roadName}
                              </div>
                              <div className="truncate text-[11px] text-[#8a8a94]">
                                <span className="capitalize">{spot.severity}</span> ·{' '}
                                {formatRelativeTime(spot.updatedAtMs, nowMs)} · {spot.stillThereVotes}{' '}
                                riders
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-bold text-[#f59e0b] tabular-nums">
                            {spot.hitCount}×
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>

        {/* Sidebar Footer Disclaimer */}
        <div className="border-t border-[#222227] px-4 py-2.5 text-[11px] leading-relaxed text-[#71717a]">
          Anonymous jolts & citizen pins from Bangladesh riders. Satire app, not affiliated with any
          government office.
        </div>
      </aside>

      {/* Modals */}
      <ReportPotholeModal
        open={reportModalOpen}
        step={reportStep}
        pickedCoords={pickedCoords}
        onClose={() => {
          setReportModalOpen(false);
          setPickingLocation(false);
          setReportStep('choose');
        }}
        onStartPickOnMap={() => {
          setReportModalOpen(false);
          setPickingLocation(true);
        }}
        onUseCurrentLocation={(coords) => {
          setPickedCoords(coords);
          setFlyTarget({ lat: coords.lat, lng: coords.lng, zoom: 14, nonce: Date.now() });
          setReportStep('form');
        }}
        onSubmitted={(record, syncedToCloud) => {
          setReportModalOpen(false);
          setReportStep('choose');
          setPickedCoords(null);
          setActiveDistrictFilter(record.district);
          setSelectedPotholeId(record.id);
          setMapZoom(14);
          setFlyTarget({ lat: record.lat, lng: record.lng, zoom: 14, nonce: Date.now() });
          setStatusBanner(
            syncedToCloud
              ? `Pothole published live to ${record.district} map.`
              : `Pothole pinned in ${record.district} (saved locally — sign in to publish globally).`
          );
          setTimeout(() => setStatusBanner(null), 4500);
        }}
      />

      <AuthorityEmailModal draft={emailDraft} onClose={() => setEmailDraft(null)} />
    </div>
  );
}
