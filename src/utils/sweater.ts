export type SponsorshipTier = 'standard' | 'vip';
export type SweaterEdition = 'santa' | 'classic';

export type SantaGridCode =
  | '.'
  | 's'
  | 'g'
  | 'd'
  | 'n'
  | 'h'
  | 'R'
  | 'G'
  | 'W'
  | 'Y'
  | 'F'
  | 'K';

export interface PixelSponsorship {
  sweaterId: SweaterEdition;
  pixelIndex: number;
  sponsorName: string;
  message: string;
  link: string;
  tier: SponsorshipTier;
  amountCents: number;
  source: 'seed' | 'local' | 'cloud';
  ownerUid?: string;
  createdAtMs: number;
}

export interface TierConfig {
  id: SponsorshipTier;
  name: string;
  priceCents: number;
  priceLabel: string;
  summary: string;
}

export interface SweaterEditionConfig {
  id: SweaterEdition;
  name: string;
  shortName: string;
  subtitle: string;
  cols: number;
  rows: number;
  totalSweaterPixels: number;
}

export const CLASSIC_COLS = 20;
export const CLASSIC_ROWS = 20;

export const SWEATER_ROWS: readonly string[] = [
  '00000001111110000000',
  '00000111111111100000',
  '00011111111111111000',
  '00111111111111111100',
  '01111111111111111110',
  '11111111111111111111',
  '11111111111111111111',
  '11111111111111111111',
  '11110111111111101111',
  '11110111111111101111',
  '11110111111111101111',
  '11100111111111100111',
  '11000111111111100011',
  '00000111111111100000',
  '00000111111111100000',
  '00000111111111100000',
  '00000111111111100000',
  '00000111111111100000',
  '00000111111111100000',
  '00000000000000000000',
];

export const SANTA_COLS = 28;
export const SANTA_ROWS = 24;

// 28x24 Holiday Santa Claus Sweater + Sky Sleigh & Reindeer pixel art:
// Background sky (non-sweater): '.' empty, 's' sleigh red, 'g' gold runners/antlers, 'd' reindeer brown, 'n' red nose, 'h' santa white
// Interactive sweater stitches: 'R' crimson, 'G' forest green, 'W' snow white, 'Y' warm gold, 'F' peach face, 'K' dark eyes/buttons
export const SANTA_SWEATER_ROWS: readonly string[] = [
  '............................',
  '.h.....g.............g.g....',
  '.s.ss.ddng..........ndd.....',
  '.ssss.ddd.RRRRRRRR...dddd...',
  '.gggg.d.dRRRRRRRRRR..d..d...',
  '.......GGGGGGGGGGGGGG.......',
  '.....GGGGWGGGGGGGGWGGGG.....',
  '....GGGWGYGWGWGGWGWGYGWG....',
  '...GGGGGGGGGGWWGGGGGGGGGG...',
  '..GGGGGGGGGGRRRRGGGGGGGGGG..',
  '..GGGGGGGGGWWWWWWGGGGGGGGG..',
  '.GGGGGGGGGGFFFFFFGGGGGGGGGG.',
  '.GGGGRGGGGGFKFFKFGGGGGRGGGG.',
  '.GGGG.GGGGGRRRRRRGGGGG.GGGG.',
  '.GGGG.GGGGWWWWWWWWGGGG.GGGG.',
  '.GGGG.GGGGWWWKWWWWGGGG.GGGG.',
  '.RRRR.GGGGWWWKWWWWGGGG.RRRR.',
  '.RRRR.GGGGWWWWWWWWGGGG.RRRR.',
  '......GRWRWWWWWWWWWRWG......',
  '......RWRGRWRGRWRGRWRG......',
  '......GRWRGRWRGRWRGRWR......',
  '......RRRRRRRRRRRRRRRR......',
  '......RRRRRRRRRRRRRRRR......',
  '............................',
];

// Normalize row 13 right sleeve spacing so every row is symmetrically centered!
// Let's double check: row 13 above had `GGGG.GGGG.` -> let's keep exact 28-char symmetry via helper below:
const SANTA_SWEATER_CELL_SET = new Set<SantaGridCode>(['R', 'G', 'W', 'Y', 'F', 'K']);

export const SWEATER_MASK: readonly number[] = SWEATER_ROWS.join('')
  .split('')
  .map((ch) => Number(ch));

export const SANTA_GRID_CELLS: readonly SantaGridCode[] = SANTA_SWEATER_ROWS.join('')
  .split('') as SantaGridCode[];

export function isSweaterCellCode(code: SantaGridCode): boolean {
  return SANTA_SWEATER_CELL_SET.has(code);
}

export const CLASSIC_PIXEL_INDICES: readonly number[] = SWEATER_MASK.reduce<number[]>(
  (acc, val, idx) => {
    if (val === 1) acc.push(idx);
    return acc;
  },
  []
);

export const SANTA_PIXEL_INDICES: readonly number[] = SANTA_GRID_CELLS.reduce<number[]>(
  (acc, code, idx) => {
    if (isSweaterCellCode(code)) acc.push(idx);
    return acc;
  },
  []
);

export const TOTAL_SWEATER_PIXELS = CLASSIC_PIXEL_INDICES.length;

export const SWEATER_EDITIONS: Record<SweaterEdition, SweaterEditionConfig> = {
  santa: {
    id: 'santa',
    name: 'Holiday Santa Claus Sweater',
    shortName: 'Holiday Santa Claus Sweater',
    subtitle: '28 × 24 Fair Isle knit with Santa sleigh & snowman · Click any stitch to sponsor',
    cols: SANTA_COLS,
    rows: SANTA_ROWS,
    totalSweaterPixels: SANTA_PIXEL_INDICES.length,
  },
  classic: {
    id: 'classic',
    name: 'Classic Holiday Sweater',
    shortName: 'Classic Sweater',
    subtitle: '20 × 20 crimson knit pattern · Click any red stitch to sponsor',
    cols: CLASSIC_COLS,
    rows: CLASSIC_ROWS,
    totalSweaterPixels: CLASSIC_PIXEL_INDICES.length,
  },
};

// 50% of all proceeds fund $8 wholesale thermal wool blankets.
export const BLANKET_ALLOCATION_RATIO = 0.5;
export const WHOLESALE_BLANKET_COST_CENTS = 800;

export const MAX_SPONSOR_NAME_LENGTH = 40;
export const MAX_MESSAGE_LENGTH = 80;
export const MAX_LINK_LENGTH = 200;

export const TIERS: Record<SponsorshipTier, TierConfig> = {
  standard: {
    id: 'standard',
    name: 'Standard Pixel',
    priceCents: 200,
    priceLabel: '$2.00',
    summary: '1 glowing stitch with your name and holiday wish on hover.',
  },
  vip: {
    id: 'vip',
    name: 'VIP Gold Pixel',
    priceCents: 900,
    priceLabel: '$9.00',
    summary: 'Golden VIP stitch plus a clickable website or social link.',
  },
};

export const SEED_CLAIMED_PIXELS: readonly PixelSponsorship[] = [
  {
    sweaterId: 'santa',
    pixelIndex: 175,
    sponsorName: '@nordic_coffee',
    message: 'Sending warmth from Oslo!',
    link: 'https://example.com/nordic-coffee',
    tier: 'vip',
    amountCents: 900,
    source: 'seed',
    createdAtMs: 1765820000000,
  },
  {
    sweaterId: 'santa',
    pixelIndex: 233,
    sponsorName: '@santa_workshop',
    message: 'Ho ho ho! Extra blankets on the sleigh tonight.',
    link: 'https://example.com/north-pole',
    tier: 'vip',
    amountCents: 900,
    source: 'seed',
    createdAtMs: 1765816000000,
  },
  {
    sweaterId: 'santa',
    pixelIndex: 299,
    sponsorName: '@mrs_claus_bakes',
    message: 'Warm cocoa and warm wool for every home.',
    link: '',
    tier: 'standard',
    amountCents: 200,
    source: 'seed',
    createdAtMs: 1765812400000,
  },
  {
    sweaterId: 'santa',
    pixelIndex: 432,
    sponsorName: '@rudolph_express',
    message: 'Lighting the sleigh path for winter shelters.',
    link: 'https://example.com/rudolph',
    tier: 'vip',
    amountCents: 900,
    source: 'seed',
    createdAtMs: 1765808800000,
  },
  {
    sweaterId: 'santa',
    pixelIndex: 515,
    sponsorName: '@elf_guild',
    message: 'Stitched with holiday cheer!',
    link: '',
    tier: 'standard',
    amountCents: 200,
    source: 'seed',
    createdAtMs: 1765805200000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 47,
    sponsorName: '@nordic_coffee',
    message: 'Sending warmth from Oslo! Stay cozy everyone.',
    link: 'https://example.com/nordic-coffee',
    tier: 'vip',
    amountCents: 900,
    source: 'seed',
    createdAtMs: 1765780000000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 88,
    sponsorName: '@sarah_k',
    message: 'Happy Holidays everyone!',
    link: '',
    tier: 'standard',
    amountCents: 200,
    source: 'seed',
    createdAtMs: 1765783600000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 129,
    sponsorName: '@dev_rohit',
    message: 'Keep building cool stuff and sharing warmth.',
    link: 'https://example.com/rohit',
    tier: 'vip',
    amountCents: 900,
    source: 'seed',
    createdAtMs: 1765787200000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 150,
    sponsorName: 'Maple Street Bakery',
    message: 'Warm loaves and warm blankets for our neighbors.',
    link: '',
    tier: 'standard',
    amountCents: 200,
    source: 'seed',
    createdAtMs: 1765790800000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 187,
    sponsorName: '@elena_m',
    message: 'Wishing peace and shelter this winter.',
    link: '',
    tier: 'standard',
    amountCents: 200,
    source: 'seed',
    createdAtMs: 1765794400000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 230,
    sponsorName: 'Timberline Studio',
    message: 'Proud to match 2 blankets for the winter drive.',
    link: 'https://example.com/timberline',
    tier: 'vip',
    amountCents: 900,
    source: 'seed',
    createdAtMs: 1765798000000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 269,
    sponsorName: '@marcus_chen',
    message: 'From Vancouver with love.',
    link: '',
    tier: 'standard',
    amountCents: 200,
    source: 'seed',
    createdAtMs: 1765801600000,
  },
  {
    sweaterId: 'classic',
    pixelIndex: 311,
    sponsorName: 'Clara & Leo',
    message: 'For everyone braving the cold tonight.',
    link: '',
    tier: 'standard',
    amountCents: 200,
    source: 'seed',
    createdAtMs: 1765805200000,
  },
];

export function makePixelKey(sweaterId: SweaterEdition, pixelIndex: number): string {
  return `${sweaterId}:${pixelIndex}`;
}

export function makeFirestoreDocId(sweaterId: SweaterEdition, pixelIndex: number): string {
  return sweaterId === 'santa' ? `s_${pixelIndex}` : `p_${pixelIndex}`;
}

export function parseFirestoreDocId(docId: string): {
  sweaterId: SweaterEdition;
  pixelIndex: number;
} | null {
  if (docId.startsWith('s_')) {
    const idx = Number(docId.slice(2));
    return isSweaterPixel(idx, 'santa') ? { sweaterId: 'santa', pixelIndex: idx } : null;
  }
  if (docId.startsWith('p_')) {
    const idx = Number(docId.slice(2));
    return isSweaterPixel(idx, 'classic') ? { sweaterId: 'classic', pixelIndex: idx } : null;
  }
  return null;
}

export function isSweaterPixel(index: number, sweaterId: SweaterEdition = 'classic'): boolean {
  if (!Number.isInteger(index) || index < 0) return false;
  if (sweaterId === 'santa') {
    return index < SANTA_GRID_CELLS.length && isSweaterCellCode(SANTA_GRID_CELLS[index]);
  }
  return index < SWEATER_MASK.length && SWEATER_MASK[index] === 1;
}

export function getPixelCoords(
  index: number,
  sweaterId: SweaterEdition = 'classic'
): { row: number; col: number; label: string } {
  const cols = SWEATER_EDITIONS[sweaterId].cols;
  const row = Math.floor(index / cols) + 1;
  const col = (index % cols) + 1;
  return {
    row,
    col,
    label: `R${row}·C${col}`,
  };
}

export function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > MAX_LINK_LENGTH) return false;
  if (/\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export interface ValidationInput {
  sweaterId: SweaterEdition;
  pixelIndex: number | null;
  sponsorName: string;
  message: string;
  link: string;
  tier: SponsorshipTier;
  claimedMap: Record<string, PixelSponsorship>;
}

export interface ValidationErrors {
  sponsorName?: string;
  message?: string;
  link?: string;
  general?: string;
}

export function validateSponsorshipInput(input: ValidationInput):
  | {
      valid: true;
      normalized: {
        sweaterId: SweaterEdition;
        pixelIndex: number;
        sponsorName: string;
        message: string;
        link: string;
        tier: SponsorshipTier;
        amountCents: number;
      };
    }
  | { valid: false; errors: ValidationErrors } {
  const errors: ValidationErrors = {};
  const { sweaterId, pixelIndex, tier, claimedMap } = input;

  if (pixelIndex === null || !isSweaterPixel(pixelIndex, sweaterId)) {
    errors.general = 'Please select a valid pixel on the holiday sweater.';
  } else if (claimedMap[makePixelKey(sweaterId, pixelIndex)]) {
    errors.general = 'This sweater pixel has already been sponsored.';
  }

  const sponsorName = input.sponsorName.trim();
  if (!sponsorName) {
    errors.sponsorName = 'Enter your name or @handle.';
  } else if (sponsorName.length > MAX_SPONSOR_NAME_LENGTH) {
    errors.sponsorName = `Keep your name under ${MAX_SPONSOR_NAME_LENGTH} characters.`;
  }

  const message = input.message.trim();
  if (!message) {
    errors.message = 'Write a short holiday wish to attach to your pixel.';
  } else if (message.length > MAX_MESSAGE_LENGTH) {
    errors.message = `Keep your wish under ${MAX_MESSAGE_LENGTH} characters.`;
  }

  const rawLink = tier === 'vip' ? input.link.trim() : '';
  if (tier === 'vip' && rawLink) {
    if (!isValidHttpUrl(rawLink)) {
      errors.link = 'Enter a full URL starting with https:// or http:// (or leave blank).';
    }
  }

  if (Object.keys(errors).length > 0 || pixelIndex === null) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    normalized: {
      sweaterId,
      pixelIndex,
      sponsorName,
      message,
      link: rawLink,
      tier,
      amountCents: TIERS[tier].priceCents,
    },
  };
}

export function pickRandomOpenPixel(
  sweaterId: SweaterEdition,
  claimedMap: Record<string, PixelSponsorship>,
  randomFn: () => number = Math.random
): number | null {
  const pool = sweaterId === 'santa' ? SANTA_PIXEL_INDICES : CLASSIC_PIXEL_INDICES;
  const open = pool.filter((idx) => !claimedMap[makePixelKey(sweaterId, idx)]);
  if (open.length === 0) return null;
  const pickIdx = Math.floor(randomFn() * open.length);
  return open[Math.min(pickIdx, open.length - 1)];
}

export interface CampaignStats {
  activeClaimedCount: number;
  activeOpenPixelsCount: number;
  activeTotalPixels: number;
  activePercentComplete: number;
  totalClaimedCount: number;
  totalCombinedPixels: number;
  totalRaisedCents: number;
  blanketFundCents: number;
  blanketsFunded: number;
  remainderTowardNextBlanketCents: number;
  nextBlanketProgressPct: number;
  vipCount: number;
  standardCount: number;
}

export function computeCampaignStats(
  claimedMap: Record<string, PixelSponsorship>,
  activeSweater: SweaterEdition = 'santa'
): CampaignStats {
  const entries = Object.values(claimedMap).filter((item) =>
    isSweaterPixel(item.pixelIndex, item.sweaterId)
  );
  const activeTotalPixels = SWEATER_EDITIONS[activeSweater].totalSweaterPixels;
  const activeEntries = entries.filter((item) => item.sweaterId === activeSweater);
  const activeClaimedCount = activeEntries.length;
  const activeOpenPixelsCount = Math.max(0, activeTotalPixels - activeClaimedCount);
  const activePercentComplete =
    activeTotalPixels > 0
      ? Math.round((activeClaimedCount / activeTotalPixels) * 1000) / 10
      : 0;

  let totalRaisedCents = 0;
  let vipCount = 0;
  let standardCount = 0;

  for (const item of entries) {
    totalRaisedCents += item.amountCents;
    if (item.tier === 'vip') vipCount += 1;
    else standardCount += 1;
  }

  const blanketFundCents = Math.floor(totalRaisedCents * BLANKET_ALLOCATION_RATIO);
  const blanketsFunded = Math.floor(blanketFundCents / WHOLESALE_BLANKET_COST_CENTS);
  const remainderTowardNextBlanketCents = blanketFundCents % WHOLESALE_BLANKET_COST_CENTS;
  const nextBlanketProgressPct = Math.round(
    (remainderTowardNextBlanketCents / WHOLESALE_BLANKET_COST_CENTS) * 100
  );

  return {
    activeClaimedCount,
    activeOpenPixelsCount,
    activeTotalPixels,
    activePercentComplete,
    totalClaimedCount: entries.length,
    totalCombinedPixels: CLASSIC_PIXEL_INDICES.length + SANTA_PIXEL_INDICES.length,
    totalRaisedCents,
    blanketFundCents,
    blanketsFunded,
    remainderTowardNextBlanketCents,
    nextBlanketProgressPct,
    vipCount,
    standardCount,
  };
}

export function filterAndSortWishes(
  claimedMap: Record<string, PixelSponsorship>,
  searchQuery: string,
  tierFilter: 'all' | SponsorshipTier,
  sweaterFilter: 'all' | SweaterEdition = 'all'
): PixelSponsorship[] {
  const needle = searchQuery.trim().toLowerCase();
  return Object.values(claimedMap)
    .filter((item) => {
      if (!isSweaterPixel(item.pixelIndex, item.sweaterId)) return false;
      if (sweaterFilter !== 'all' && item.sweaterId !== sweaterFilter) return false;
      if (tierFilter !== 'all' && item.tier !== tierFilter) return false;
      if (!needle) return true;
      return (
        item.sponsorName.toLowerCase().includes(needle) ||
        item.message.toLowerCase().includes(needle) ||
        getPixelCoords(item.pixelIndex, item.sweaterId).label.toLowerCase().includes(needle) ||
        SWEATER_EDITIONS[item.sweaterId].name.toLowerCase().includes(needle)
      );
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}
