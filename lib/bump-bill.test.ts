import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUMP_TARIFF,
  aggregateDistrictStats,
  calculateBumpBill,
  computeSiteTotals,
  draftAuthorityEmail,
  draftRideComplaintEmail,
  findNearestDistrict,
  formatBdt,
  formatCompactCount,
  formatSouthAsianNumber,
  isValidFirebaseStorageUrl,
  isWithinBangladeshBounds,
  resolveAuthorityForSpot,
  validateIncidentInput,
  validatePotholeInput,
} from './bump-bill';
import { BANGLADESH_DISTRICTS, SEED_INCIDENTS, SEED_POTHOLES } from './bangladesh-data';

test('Bangladesh district registry covers all 64 districts and 8 divisions', () => {
  assert.equal(BANGLADESH_DISTRICTS.length, 64);
  const divisions = new Set(BANGLADESH_DISTRICTS.map((d) => d.division));
  assert.equal(divisions.size, 8);
});

test('calculateBumpBill computes BDT totals and applies bad-stretch surcharge correctly', () => {
  const mirpurRide = calculateBumpBill({ minor: 7, major: 5, severe: 2 });
  assert.equal(mirpurRide.totalJolts, 14);
  assert.equal(mirpurRide.surchargeApplied, true);
  assert.equal(mirpurRide.surchargeAmount, BUMP_TARIFF.badStretchSurcharge);
  assert.equal(mirpurRide.totalBdt, 970);

  const minorOnlyRide = calculateBumpBill({ minor: 4, major: 0, severe: 0 });
  assert.equal(minorOnlyRide.surchargeApplied, false);
  assert.equal(minorOnlyRide.surchargeAmount, 0);
  assert.equal(minorOnlyRide.totalBdt, 40);
});

test('South Asian number & BDT formatting matches Bangladeshi lakh notation', () => {
  assert.equal(formatSouthAsianNumber(970), '970');
  assert.equal(formatSouthAsianNumber(18420), '18,420');
  assert.equal(formatSouthAsianNumber(124850), '1,24,850');
  assert.equal(formatSouthAsianNumber(1647701), '16,47,701');
  assert.equal(formatBdt(124850), '৳1,24,850');
  assert.equal(formatCompactCount(18420), '18k');
  assert.equal(formatCompactCount(2410), '2.4k');
});

test('resolveAuthorityForSpot routes to DNCC, DSCC, RHD, City Corporations, and LGED accurately', () => {
  assert.equal(resolveAuthorityForSpot('Dhaka', 'Mirpur-10 Roundabout', 23.8069).code, 'DNCC');
  assert.equal(resolveAuthorityForSpot('Dhaka', 'Dhanmondi Satmasjid Road', 23.7511).code, 'DSCC');
  assert.equal(resolveAuthorityForSpot('Dhaka', 'Jatrabari Flyover', 23.7104).code, 'DSCC');
  assert.equal(resolveAuthorityForSpot('Gazipur', 'Dhaka-Mymensingh Highway (N3)', 23.9461).code, 'RHD');
  assert.equal(resolveAuthorityForSpot('Chattogram', 'Agrabad Access Road', 22.3256).code, 'CCC');
  assert.equal(resolveAuthorityForSpot('Sylhet', 'Ambarkhana Point', 24.9048).code, 'SCC');
  assert.equal(resolveAuthorityForSpot('Tangail', 'Local Bazar Road', 24.25).code, 'LGED');
});

test('findNearestDistrict snaps GPS coordinates to the nearest Bangladesh district', () => {
  assert.equal(findNearestDistrict(23.8069, 90.3687).name, 'Dhaka');
  assert.equal(findNearestDistrict(22.3569, 91.7832).name, 'Chattogram');
  assert.equal(findNearestDistrict(24.8949, 91.8687).name, 'Sylhet');
  assert.equal(isWithinBangladeshBounds(23.81, 90.41), true);
  assert.equal(isWithinBangladeshBounds(51.5, -0.12), false);
});

test('draftAuthorityEmail and draftRideComplaintEmail produce valid mailto links and copy', () => {
  const email = draftAuthorityEmail(SEED_POTHOLES[0]);
  assert.equal(email.to, 'chief.engineer@dncc.gov.bd');
  assert.ok(email.mailtoUrl.startsWith('mailto:'));
  assert.ok(email.body.includes('Mirpur-10'));
  assert.ok(email.body.includes('https://www.google.com/maps?q='));

  const rideBill = calculateBumpBill({ minor: 7, major: 5, severe: 2 });
  const rideEmail = draftRideComplaintEmail({
    routeLabel: 'Mirpur-10 → Farmgate',
    district: 'Dhaka',
    distanceKm: 10.4,
    bill: rideBill,
    reportCode: 'DGBD-20261227-1042',
  });
  assert.ok(rideEmail.subject.includes('৳970'));
  assert.ok(rideEmail.body.includes('DGBD-20261227-1042'));
});

test('validation rejects invalid bounds or empty fields and accepts valid submissions', () => {
  assert.equal(
    validatePotholeInput({
      roadName: ' ',
      district: 'Dhaka',
      division: 'Dhaka',
      lat: 23.81,
      lng: 90.41,
      severity: 'severe',
    }).valid,
    false
  );
  assert.equal(
    validatePotholeInput({
      roadName: 'Mirpur-11 Main Road',
      district: 'Dhaka',
      division: 'Dhaka',
      lat: 10.0,
      lng: 90.41,
      severity: 'major',
    }).valid,
    false
  );
  assert.equal(
    validatePotholeInput({
      roadName: 'Mirpur-11 Main Road',
      district: 'Dhaka',
      division: 'Dhaka',
      lat: 23.818,
      lng: 90.365,
      severity: 'severe',
      notes: 'Deep crater near bus stop',
    }).valid,
    true
  );
  assert.equal(
    validateIncidentInput({
      title: 'No',
      description: 'Short',
      roadName: 'Road 1',
      district: 'Dhaka',
      category: 'crater',
    }).valid,
    false
  );
});

test('aggregateDistrictStats separates Live real counts from Demo basePotholes inflation', () => {
  // Live mode with zero real docs returns empty clusters
  assert.equal(aggregateDistrictStats([], false).length, 0);

  // Live mode with 1 real Dhaka doc reports exact count = 1 (no 18,420 inflation)
  const liveClusters = aggregateDistrictStats(
    [
      {
        ...SEED_POTHOLES[0],
        id: 'live-dhk-1',
        hitCount: 3,
        source: 'firestore',
      },
    ],
    false
  );
  assert.equal(liveClusters.length, 1);
  assert.equal(liveClusters[0].district, 'Dhaka');
  assert.equal(liveClusters[0].totalPotholes, 1);
  assert.equal(liveClusters[0].totalJolts, 3);

  // Demo mode includes 64 districts & basePotholes
  const demoBaseline = aggregateDistrictStats(SEED_POTHOLES, true);
  assert.equal(demoBaseline.length, 64);
  assert.equal(demoBaseline[0].district, 'Dhaka');
  const dhakaBefore = demoBaseline[0].totalPotholes;

  const withNewSpot = aggregateDistrictStats(
    [
      ...SEED_POTHOLES,
      {
        ...SEED_POTHOLES[0],
        id: 'local-test-1',
        hitCount: 1,
        source: 'local',
      },
    ],
    true
  );
  const dhakaAfter = withNewSpot.find((d) => d.district === 'Dhaka')!.totalPotholes;
  assert.equal(dhakaAfter, dhakaBefore + 1);
});

test('computeSiteTotals returns exact Firestore counts in Live mode without 11420 photo offset', () => {
  const liveEmpty = computeSiteTotals({
    potholes: SEED_POTHOLES,
    incidents: SEED_INCIDENTS,
    localOverrides: {},
    demoMode: false,
  });
  assert.equal(liveEmpty.totalPotholes, 0);
  assert.equal(liveEmpty.totalJolts, 0);
  assert.equal(liveEmpty.totalContributors, 0);
  assert.equal(liveEmpty.totalPhotos, 0);

  const liveOne = computeSiteTotals({
    potholes: [
      {
        ...SEED_POTHOLES[0],
        id: 'fs-1',
        reporterId: 'anon_user_1',
        hitCount: 2,
        hasPhoto: true,
        photoUrl: 'https://firebasestorage.googleapis.com/v0/b/hypnic-cooler-0tpdm.firebasestorage.app/o/uploads%2Fpotholes%2Fanon_user_1%2Ffs-1.webp?alt=media',
        source: 'firestore',
      },
    ],
    incidents: [],
    localOverrides: {},
    demoMode: false,
  });
  assert.equal(liveOne.totalPotholes, 1);
  assert.equal(liveOne.totalJolts, 2);
  assert.equal(liveOne.totalContributors, 1);
  assert.equal(liveOne.totalPhotos, 1);

  const demoTotals = computeSiteTotals({
    potholes: SEED_POTHOLES,
    incidents: SEED_INCIDENTS,
    localOverrides: {},
    demoMode: true,
  });
  // No fake 11420 photo offset even in demo mode
  assert.ok(demoTotals.totalPhotos < 100);
  assert.ok(demoTotals.totalPotholes > 100000);
});

test('isValidFirebaseStorageUrl allows valid Firebase Storage URLs and rejects unsafe schemes/hosts', () => {
  assert.equal(
    isValidFirebaseStorageUrl(
      'https://firebasestorage.googleapis.com/v0/b/hypnic-cooler-0tpdm.firebasestorage.app/o/uploads%2Fpotholes%2Fu1%2Fp1.webp?alt=media&token=abc'
    ),
    true
  );
  assert.equal(
    isValidFirebaseStorageUrl('https://hypnic-cooler-0tpdm.firebasestorage.app/uploads/p1.jpg'),
    true
  );
  assert.equal(isValidFirebaseStorageUrl('javascript:alert(1)'), false);
  assert.equal(isValidFirebaseStorageUrl('data:image/png;base64,iVBORw0KGgo='), false);
  assert.equal(isValidFirebaseStorageUrl('https://evil.example.com/photo.jpg'), false);
});
