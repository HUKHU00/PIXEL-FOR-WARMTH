import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASSIC_COLS,
  CLASSIC_PIXEL_INDICES,
  computeCampaignStats,
  filterAndSortWishes,
  formatCurrency,
  getPixelCoords,
  isSweaterPixel,
  makePixelKey,
  parseFirestoreDocId,
  pickRandomOpenPixel,
  SANTA_COLS,
  SANTA_PIXEL_INDICES,
  SANTA_ROWS,
  SANTA_SWEATER_ROWS,
  SEED_CLAIMED_PIXELS,
  SWEATER_ROWS,
  validateSponsorshipInput,
  type PixelSponsorship,
} from './sweater';

function buildSeedMap(): Record<string, PixelSponsorship> {
  const map: Record<string, PixelSponsorship> = {};
  for (const item of SEED_CLAIMED_PIXELS) {
    map[makePixelKey(item.sweaterId, item.pixelIndex)] = item;
  }
  return map;
}

test('classic and santa sweater grids have exact dimensions and valid seed pixels', () => {
  assert.equal(SWEATER_ROWS.length, 20);
  for (const row of SWEATER_ROWS) {
    assert.equal(row.length, CLASSIC_COLS);
  }

  assert.equal(SANTA_SWEATER_ROWS.length, SANTA_ROWS);
  for (let r = 0; r < SANTA_SWEATER_ROWS.length; r += 1) {
    assert.equal(
      SANTA_SWEATER_ROWS[r].length,
      SANTA_COLS,
      `Santa row ${r} must be ${SANTA_COLS} chars`
    );
  }

  assert.ok(CLASSIC_PIXEL_INDICES.length > 200);
  assert.ok(SANTA_PIXEL_INDICES.length > 250);

  for (const seed of SEED_CLAIMED_PIXELS) {
    assert.equal(
      isSweaterPixel(seed.pixelIndex, seed.sweaterId),
      true,
      `Seed ${seed.sweaterId}:${seed.pixelIndex} must be on its sweater`
    );
  }
});

test('getPixelCoords converts indices for both 20-col classic and 28-col santa grids', () => {
  assert.deepEqual(getPixelCoords(47, 'classic'), { row: 3, col: 8, label: 'R3·C8' });
  assert.deepEqual(getPixelCoords(175, 'santa'), { row: 7, col: 8, label: 'R7·C8' });
});

test('parseFirestoreDocId distinguishes p_ classic and s_ santa documents', () => {
  assert.deepEqual(parseFirestoreDocId('p_47'), { sweaterId: 'classic', pixelIndex: 47 });
  assert.deepEqual(parseFirestoreDocId('s_175'), { sweaterId: 'santa', pixelIndex: 175 });
  assert.equal(parseFirestoreDocId('x_99'), null);
});

test('computeCampaignStats calculates combined raised amount and active sweater progress', () => {
  const stats = computeCampaignStats(buildSeedMap(), 'santa');
  // Seed has 6 VIP ($54) + 7 Standard ($14) = $68.00 across both sweaters -> $34.00 blanket fund -> 4 blankets
  assert.equal(stats.activeClaimedCount, 5);
  assert.equal(stats.totalClaimedCount, 13);
  assert.equal(stats.totalRaisedCents, 6800);
  assert.equal(stats.blanketFundCents, 3400);
  assert.equal(stats.blanketsFunded, 4);
  assert.equal(formatCurrency(stats.totalRaisedCents), '$68.00');
});

test('validateSponsorshipInput enforces required fields and per-edition claimed check', () => {
  const claimedMap = buildSeedMap();

  const alreadyTaken = validateSponsorshipInput({
    sweaterId: 'santa',
    pixelIndex: 175,
    sponsorName: '@tester',
    message: 'Warm wishes!',
    link: '',
    tier: 'standard',
    claimedMap,
  });
  assert.equal(alreadyTaken.valid, false);

  const validSanta = validateSponsorshipInput({
    sweaterId: 'santa',
    pixelIndex: 176,
    sponsorName: '  @alex_travels  ',
    message: '  Sending warmth from New York!  ',
    link: 'https://alextravels.org',
    tier: 'vip',
    claimedMap,
  });
  assert.equal(validSanta.valid, true);
  if (validSanta.valid) {
    assert.equal(validSanta.normalized.sweaterId, 'santa');
    assert.equal(validSanta.normalized.amountCents, 900);
  }
});

test('pickRandomOpenPixel picks unclaimed stitch on requested edition', () => {
  const claimedMap = buildSeedMap();
  const picked = pickRandomOpenPixel('santa', claimedMap, () => 0.42);
  assert.notEqual(picked, null);
  if (picked !== null) {
    assert.equal(isSweaterPixel(picked, 'santa'), true);
    assert.equal(claimedMap[makePixelKey('santa', picked)], undefined);
  }
});

test('filterAndSortWishes supports sweater edition and tier filters', () => {
  const claimedMap = buildSeedMap();
  const santaOnly = filterAndSortWishes(claimedMap, '', 'all', 'santa');
  assert.equal(santaOnly.length, 5);

  const santaVips = filterAndSortWishes(claimedMap, '', 'vip', 'santa');
  assert.equal(santaVips.length, 3);
});
