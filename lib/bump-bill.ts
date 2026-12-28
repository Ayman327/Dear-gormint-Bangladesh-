import {
  BANGLADESH_DISTRICTS,
  MINISTRY_CC_EMAIL,
  ROAD_AUTHORITIES,
  type BangladeshDistrict,
  type CitizenIncidentRecord,
  type IncidentCategory,
  type PotholeRecord,
  type RoadAuthority,
  type Severity,
} from './bangladesh-data';

export const FIREBASE_STORAGE_URL_REGEX =
  /^https:\/\/(firebasestorage\.googleapis\.com\/v0\/b\/[a-zA-Z0-9._-]+\/o\/[^\s"'<>]+|[a-zA-Z0-9._-]+\.firebasestorage\.app\/[^\s"'<>]+)$/;

export function isValidFirebaseStorageUrl(url: string): boolean {
  return (
    typeof url === 'string' &&
    url.length >= 12 &&
    url.length <= 1024 &&
    FIREBASE_STORAGE_URL_REGEX.test(url)
  );
}

export const BUMP_TARIFF = {
  minor: 10,
  major: 50,
  severe: 200,
  badStretchSurcharge: 250,
} as const;

export const BD_BOUNDS = {
  minLat: 20.3,
  maxLat: 26.8,
  minLng: 88.0,
  maxLng: 92.8,
} as const;

export interface BumpBillInput {
  minor: number;
  major: number;
  severe: number;
}

export interface BumpBillBreakdown {
  minorCount: number;
  majorCount: number;
  severeCount: number;
  minorTotal: number;
  majorTotal: number;
  severeTotal: number;
  surchargeApplied: boolean;
  surchargeAmount: number;
  totalJolts: number;
  totalBdt: number;
}

export function calculateBumpBill(input: BumpBillInput): BumpBillBreakdown {
  const minorCount = Math.max(0, Math.floor(input.minor));
  const majorCount = Math.max(0, Math.floor(input.major));
  const severeCount = Math.max(0, Math.floor(input.severe));

  const minorTotal = minorCount * BUMP_TARIFF.minor;
  const majorTotal = majorCount * BUMP_TARIFF.major;
  const severeTotal = severeCount * BUMP_TARIFF.severe;
  const surchargeApplied = majorCount > 0 || severeCount > 0;
  const surchargeAmount = surchargeApplied ? BUMP_TARIFF.badStretchSurcharge : 0;
  const totalJolts = minorCount + majorCount + severeCount;
  const totalBdt = minorTotal + majorTotal + severeTotal + surchargeAmount;

  return {
    minorCount,
    majorCount,
    severeCount,
    minorTotal,
    majorTotal,
    severeTotal,
    surchargeApplied,
    surchargeAmount,
    totalJolts,
    totalBdt,
  };
}

export function formatSouthAsianNumber(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  if (digits.length <= 3) return `${sign}${digits}`;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const formattedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}${formattedRest},${lastThree}`;
}

export function formatCompactCount(value: number): string {
  if (value >= 10000) return `${Math.round(value / 1000)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(value));
}

export function formatBdt(amount: number): string {
  return `৳${formatSouthAsianNumber(amount)}`;
}

export function formatRelativeTime(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function isWithinBangladeshBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= BD_BOUNDS.minLat &&
    lat <= BD_BOUNDS.maxLat &&
    lng >= BD_BOUNDS.minLng &&
    lng <= BD_BOUNDS.maxLng
  );
}

export function findNearestDistrict(lat: number, lng: number): BangladeshDistrict {
  let nearest = BANGLADESH_DISTRICTS[0];
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const d of BANGLADESH_DISTRICTS) {
    const dLat = d.lat - lat;
    const dLng = d.lng - lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      nearest = d;
    }
  }
  return nearest;
}

const HIGHWAY_REGEX = /\b(highway|expressway|bypass|n1|n2|n3|n4|n5|n6|n7|n8|n405|n706|biswa\s*road|bishwa\s*road|aricha|mymensingh\s*road|brt)\b/i;
const DHAKA_SOUTH_REGEX = /\b(dhanmondi|motijheel|jatrabari|old\s*dhaka|puran\s*dhaka|azimpur|shahbagh|khilgaon|malibagh|shantinagar|gulistan|paltan|sadarghat|lalbagh|kamrangirchar|demra|mugda|wari|ramna|new\s*market|nilkhet|science\s*lab|elephant\s*road|kalabagan|satmasjid|shapla)\b/i;
const DHAKA_NORTH_REGEX = /\b(mirpur|uttara|gulshan|banani|mohammadpur|badda|rampura|farmgate|agargaon|kazipara|shewrapara|pallabi|cantonment|kuril|nikunja|baridhara|bashundhara|mohakhali|tejgaon|adabor|bosila|shyamoli|kallyanpur|gabtoli|uttarkhan|dakshinkhan)\b/i;

export function resolveAuthorityForSpot(
  districtName: string,
  roadName: string,
  lat: number
): RoadAuthority {
  if (HIGHWAY_REGEX.test(roadName)) {
    return ROAD_AUTHORITIES.RHD;
  }

  const normalizedDistrict = districtName.trim().toLowerCase();

  if (normalizedDistrict === 'dhaka') {
    if (DHAKA_SOUTH_REGEX.test(roadName)) return ROAD_AUTHORITIES.DSCC;
    if (DHAKA_NORTH_REGEX.test(roadName)) return ROAD_AUTHORITIES.DNCC;
    return lat < 23.755 ? ROAD_AUTHORITIES.DSCC : ROAD_AUTHORITIES.DNCC;
  }

  const matchedDistrict = BANGLADESH_DISTRICTS.find(
    (d) => d.name.toLowerCase() === normalizedDistrict
  );

  if (matchedDistrict?.cityCorpCode && ROAD_AUTHORITIES[matchedDistrict.cityCorpCode]) {
    return ROAD_AUTHORITIES[matchedDistrict.cityCorpCode];
  }

  return ROAD_AUTHORITIES.LGED;
}

export interface AuthorityEmailDraft {
  authority: RoadAuthority;
  to: string;
  cc: string;
  subject: string;
  body: string;
  mailtoUrl: string;
}

export function draftAuthorityEmail(pothole: PotholeRecord): AuthorityEmailDraft {
  const authority = ROAD_AUTHORITIES[pothole.authorityCode] || ROAD_AUTHORITIES.RHD;
  const severityPrice = BUMP_TARIFF[pothole.severity];
  const estimatedBill = pothole.hitCount * severityPrice;
  const mapsLink = `https://www.google.com/maps?q=${pothole.lat.toFixed(5)},${pothole.lng.toFixed(5)}`;
  const severityTitle =
    pothole.severity.charAt(0).toUpperCase() + pothole.severity.slice(1);

  const subject = `[Road Repair Request] ${severityTitle} pothole on ${pothole.roadName}, ${pothole.district}`;
  const body = [
    `Dear Respected ${authority.name},`,
    '',
    `I am writing to report a ${pothole.severity} road pothole logged by riders on the Dear Gormint BD live pothole map:`,
    '',
    `• Location: ${pothole.roadName}`,
    `• District / Division: ${pothole.district}, ${pothole.division}`,
    `• GPS Coordinates: ${pothole.lat.toFixed(5)}, ${pothole.lng.toFixed(5)}`,
    `• Map Link: ${mapsLink}`,
    `• Severity: ${severityTitle} (${formatBdt(severityPrice)} satirical bump tariff)`,
    `• Community Jolts Logged: ${pothole.hitCount}× (${pothole.stillThereVotes} rider confirmations)`,
    `• Running Satirical Bump Bill for this crater: ${formatBdt(estimatedBill)}`,
    pothole.notes ? `• Field Note: ${pothole.notes}` : null,
    '',
    `Kindly inspect and repair this stretch so daily commuters, motorcycles, rickshaws, and ambulances can travel safely.`,
    '',
    `Respectfully,`,
    `A concerned commuter (via Dear Gormint BD — Open Civic Pothole Map)`,
    `Note: Bump bill figures are humorous satire; location & safety risk are real.`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const mailtoUrl = `mailto:${encodeURIComponent(authority.email)}?cc=${encodeURIComponent(
    authority.ccEmail || MINISTRY_CC_EMAIL
  )}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return {
    authority,
    to: authority.email,
    cc: authority.ccEmail || MINISTRY_CC_EMAIL,
    subject,
    body,
    mailtoUrl,
  };
}

export function generateReportCode(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const tail = String(Math.abs(nowMs % 9000) + 1000);
  return `DGBD-${y}${m}${day}-${tail}`;
}

export function draftRideComplaintEmail(params: {
  routeLabel: string;
  district: string;
  distanceKm: number;
  bill: BumpBillBreakdown;
  reportCode: string;
}): AuthorityEmailDraft {
  const authority = resolveAuthorityForSpot(params.district, params.routeLabel, 23.8);
  const subject = `[Dear Gormint BD Invoice ${params.reportCode}] ${params.bill.totalJolts} jolts (${formatBdt(
    params.bill.totalBdt
  )}) on ${params.routeLabel}`;
  const body = [
    `Dear Respected ${authority.name},`,
    '',
    `Here is my itemised satirical "Bump Bill" from a ${params.distanceKm.toFixed(
      1
    )} km ride on ${params.routeLabel} (${params.district}):`,
    '',
    `Report ID: ${params.reportCode}`,
    `• Severe impacts (${params.bill.severeCount} × ৳200): ${formatBdt(params.bill.severeTotal)}`,
    `• Major impacts (${params.bill.majorCount} × ৳50): ${formatBdt(params.bill.majorTotal)}`,
    `• Minor impacts (${params.bill.minorCount} × ৳10): ${formatBdt(params.bill.minorTotal)}`,
    params.bill.surchargeApplied
      ? `• Bad-stretch surcharge: ${formatBdt(params.bill.surchargeAmount)}`
      : `• Bad-stretch surcharge: ৳0`,
    `----------------------------------`,
    `TOTAL BUMP BILL: ${formatBdt(params.bill.totalBdt)} (${params.bill.totalJolts} jolts)`,
    '',
    `Disclaimer: Amounts are satirical estimates, not legal claims — please repair this stretch so commuters and suspensions survive.`,
  ].join('\n');

  const mailtoUrl = `mailto:${encodeURIComponent(authority.email)}?cc=${encodeURIComponent(
    authority.ccEmail
  )}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return {
    authority,
    to: authority.email,
    cc: authority.ccEmail,
    subject,
    body,
    mailtoUrl,
  };
}

export interface DistrictClusterSummary {
  district: string;
  bnName: string;
  division: string;
  lat: number;
  lng: number;
  totalPotholes: number;
  totalJolts: number;
  severeCount: number;
  majorCount: number;
  minorCount: number;
  latestUpdatedMs: number;
  spotCount: number;
}

export function aggregateDistrictStats(
  potholes: PotholeRecord[],
  includeDemoBase = false
): DistrictClusterSummary[] {
  const byDistrict = new Map<string, PotholeRecord[]>();
  for (const p of potholes) {
    if (p.status === 'fixed') continue;
    const list = byDistrict.get(p.district) ?? [];
    list.push(p);
    byDistrict.set(p.district, list);
  }

  const summaries: DistrictClusterSummary[] = [];

  for (const d of BANGLADESH_DISTRICTS) {
    const spots = byDistrict.get(d.name) ?? [];
    if (!includeDemoBase && spots.length === 0) {
      continue;
    }

    let extraPotholes = 0;
    let extraJolts = 0;
    let severeSpots = 0;
    let majorSpots = 0;
    let minorSpots = 0;
    let latestUpdatedMs = spots.length > 0 ? 0 : Date.UTC(2026, 11, 27, 9, 0, 0);

    for (const s of spots) {
      if (s.source !== 'seed') {
        extraPotholes += 1;
        extraJolts += s.hitCount;
      }
      if (s.severity === 'severe') severeSpots += 1;
      else if (s.severity === 'major') majorSpots += 1;
      else minorSpots += 1;
      if (s.updatedAtMs > latestUpdatedMs) latestUpdatedMs = s.updatedAtMs;
    }

    const totalPotholes = includeDemoBase ? d.basePotholes + extraPotholes : spots.length;
    const totalJolts = includeDemoBase
      ? d.baseJolts + extraJolts
      : spots.reduce((sum, s) => sum + s.hitCount, 0);

    let severeCount = severeSpots;
    let majorCount = majorSpots;
    let minorCount = minorSpots;

    if (includeDemoBase) {
      const spotSum = severeSpots + majorSpots + minorSpots;
      const severeRatio = spotSum > 0 ? severeSpots / spotSum : 0.36;
      const majorRatio = spotSum > 0 ? majorSpots / spotSum : 0.44;
      severeCount = Math.round(totalPotholes * severeRatio);
      majorCount = Math.round(totalPotholes * majorRatio);
      minorCount = Math.max(0, totalPotholes - severeCount - majorCount);
    }

    summaries.push({
      district: d.name,
      bnName: d.bnName,
      division: d.division,
      lat: d.lat,
      lng: d.lng,
      totalPotholes,
      totalJolts,
      severeCount,
      majorCount,
      minorCount,
      latestUpdatedMs: latestUpdatedMs || Date.UTC(2026, 11, 27, 9, 0, 0),
      spotCount: spots.length,
    });
  }

  return summaries.sort((a, b) => b.totalPotholes - a.totalPotholes);
}

export interface SiteTotals {
  totalPotholes: number;
  totalJolts: number;
  totalContributors: number;
  totalPhotos: number;
}

export function computeSiteTotals(params: {
  potholes: PotholeRecord[];
  incidents: CitizenIncidentRecord[];
  localOverrides: Record<string, { hitCountDelta: number }>;
  demoMode: boolean;
}): SiteTotals {
  const { potholes, incidents, localOverrides, demoMode } = params;

  if (!demoMode) {
    const livePotholes = potholes.filter((p) => p.source !== 'seed');
    const liveIncidents = incidents.filter((i) => i.source !== 'seed');
    const totalJolts = livePotholes.reduce((sum, p) => sum + p.hitCount, 0);
    const contributors = new Set<string>();
    for (const p of livePotholes) {
      if (p.reporterId) contributors.add(p.reporterId);
    }
    for (const i of liveIncidents) {
      if (i.reporterId) contributors.add(i.reporterId);
    }
    const totalPhotos =
      livePotholes.filter((p) => Boolean(p.photoUrl || p.photoPreview || p.hasPhoto)).length +
      liveIncidents.filter((i) => Boolean(i.photoUrl || i.photoPreview || i.hasPhoto)).length;

    return {
      totalPotholes: livePotholes.length,
      totalJolts,
      totalContributors: contributors.size,
      totalPhotos,
    };
  }

  const basePotholes = BANGLADESH_DISTRICTS.reduce((sum, d) => sum + d.basePotholes, 0);
  const baseJolts = BANGLADESH_DISTRICTS.reduce((sum, d) => sum + d.baseJolts, 0);
  const addedPotholes = potholes.filter((p) => p.source !== 'seed').length;
  const extraJolts =
    potholes.filter((p) => p.source !== 'seed').reduce((sum, p) => sum + p.hitCount, 0) +
    Object.values(localOverrides).reduce((sum, ov) => sum + ov.hitCountDelta, 0);
  const realPhotoCount =
    potholes.filter((p) => Boolean(p.photoUrl || p.photoPreview || p.hasPhoto)).length +
    incidents.filter((i) => Boolean(i.photoUrl || i.photoPreview || i.hasPhoto)).length;

  return {
    totalPotholes: basePotholes + addedPotholes,
    totalJolts: baseJolts + extraJolts,
    totalContributors: 24812 + addedPotholes,
    totalPhotos: realPhotoCount,
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePotholeInput(input: {
  roadName: string;
  district: string;
  division: string;
  lat: number;
  lng: number;
  severity: Severity;
  notes?: string;
}): ValidationResult {
  const road = input.roadName.trim();
  if (road.length < 2 || road.length > 140) {
    return { valid: false, error: 'Road name or landmark must be between 2 and 140 characters.' };
  }
  if (!isWithinBangladeshBounds(input.lat, input.lng)) {
    return { valid: false, error: 'Selected pin must be within Bangladesh borders.' };
  }
  if (!['minor', 'major', 'severe'].includes(input.severity)) {
    return { valid: false, error: 'Please choose Minor, Major, or Severe severity.' };
  }
  if (input.notes && input.notes.trim().length > 400) {
    return { valid: false, error: 'Field note must be 400 characters or fewer.' };
  }
  if (!input.district.trim() || !input.division.trim()) {
    return { valid: false, error: 'Please select a Bangladesh district.' };
  }
  return { valid: true };
}

export function validateIncidentInput(input: {
  title: string;
  description: string;
  roadName: string;
  district: string;
  category: IncidentCategory;
}): ValidationResult {
  if (input.title.trim().length < 3 || input.title.trim().length > 120) {
    return { valid: false, error: 'Headline must be between 3 and 120 characters.' };
  }
  if (input.description.trim().length < 5 || input.description.trim().length > 600) {
    return { valid: false, error: 'Details must be between 5 and 600 characters.' };
  }
  if (input.roadName.trim().length < 2 || input.roadName.trim().length > 140) {
    return { valid: false, error: 'Road / spot name must be between 2 and 140 characters.' };
  }
  if (!input.district.trim()) {
    return { valid: false, error: 'Please choose a district.' };
  }
  return { valid: true };
}
