import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUMP_TARIFF,
  aggregateDistrictStats,
  calculateBumpBill,
  draftAuthorityEmail,
  draftRideComplaintEmail,
  findNearestDistrict,
  formatBdt,
  formatCompactCount,
  formatSouthAsianNumber,
  isWithinBangladeshBounds,
  resolveAuthorityForSpot,
  validateIncidentInput,
  validatePotholeInput,
} from './bump-bill';
import { BANGLADESH_DISTRICTS, SEED_POTHOLES } from './bangladesh-data';

test('Bangladesh district registry covers all 64 districts and 8 divisions', () => {
  assert.equal(BANGLADESH_DISTRICTS.length, 64);
  const divisions = new Set(BANGLADESH_DISTRICTS.map((d) => d.division));
  assert.equal(divisions.size, 8);
});

test('calculateBumpBill computes BDT totals and applies bad-stretch surcharge correctly', () => {
  const mirpurRide = calculateBumpBill({ minor: 7, major: 5, severe: 2 });
  // 7*10 + 5*50 + 2*200 + 250 = 70 + 250 + 400 + 250 = 970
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

test('aggregateDistrictStats ranks Dhaka first and increments when new reports are added', () => {
  const baseline = aggregateDistrictStats(SEED_POTHOLES);
  assert.equal(baseline[0].district, 'Dhaka');
  const dhakaBefore = baseline[0].totalPotholes;

  const withNewSpot = aggregateDistrictStats([
    ...SEED_POTHOLES,
    {
      ...SEED_POTHOLES[0],
      id: 'local-test-1',
      hitCount: 1,
      source: 'local',
    },
  ]);
  const dhakaAfter = withNewSpot.find((d) => d.district === 'Dhaka')!.totalPotholes;
  assert.equal(dhakaAfter, dhakaBefore + 1);
});
