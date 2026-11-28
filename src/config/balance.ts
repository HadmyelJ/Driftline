/**
 * Every number that changes how Driftline feels lives in this file.
 * Names and blurbs live here too, so a new claim is one edit.
 *
 * If you know Python, treat this as the constants module.
 * Do not import the screen from here. src/game/economy.ts reads these
 * numbers and returns new totals. The DOM never does its own math.
 *
 * Costs use: nextCost = baseCost * costGrowth ** level
 * Level starts at 0, so the first purchase costs exactly baseCost.
 *
 * Seam yield (on a body) multiplies ore from taps and from drones.
 * Credit quality is sqrt(yield): a ×4 seam mints twice the credits
 * per ore the refinery burns. Richer rock is better feed, not a new currency.
 */

export const SAVE_KEY = 'driftline-save-v1'
export const SAVE_VERSION = 1
export const logLimit = 12

export const timing = {
  /** How often the visible tab applies mining and refining. */
  tickMs: 100,
  /** How often the claim is written to localStorage. Buys also save immediately. */
  saveEveryMs: 2500,
  /** Unmanned work stops accruing after this many hours away. */
  offlineCapHours: 8,
  /** Welcome-back summary appears only after this much time away. */
  welcomeAfterSeconds: 20,
  /**
   * Gaps shorter than a frame are dropped so two timers can't pay the same instant twice.
   * Anything longer is mined, and the summary only appears after welcomeAfterSeconds.
   */
  skipGapsUnderMs: 40,
} as const

/** A returning player with less than this hauled or minted gets no summary. */
export const offlineNotable = {
  ore: 0.5,
  credits: 0.05,
} as const

export const curves = {
  drill: {
    /** Ore per tap at drill level 0, before seam yield and the colony core. */
    baseOre: 1,
    /** Each drill level multiplies ore per tap by this. */
    perLevel: 1.15,
    baseCost: 12,
    costGrowth: 1.22,
  },
  drone: {
    /** Ore per second from one drone, before seam, overclock, and the colony core. */
    each: 0.25,
    baseCost: 30,
    costGrowth: 1.16,
  },
  refinery: {
    baseCost: 80,
    costGrowth: 1.85,
    /** Ore per second the first refinery line wants to burn. */
    baseOrePerSec: 0.45,
    /** Each extra line multiplies the burn rate. */
    rateGrowth: 1.32,
    /** Credits minted per ore burned, before catalyst and rock quality. */
    baseRatio: 0.16,
  },
  overclock: {
    baseCost: 12,
    costGrowth: 1.58,
    /** Added to the drone multiplier. Rank 2 is 1 + 2 * 0.2 = ×1.4. */
    multPerLevel: 0.2,
  },
  catalyst: {
    baseCost: 18,
    costGrowth: 1.55,
    /** Added to credits-per-ore. Rock quality still multiplies the total. */
    ratioPerLevel: 0.03,
  },
  core: {
    baseCost: 24,
    costGrowth: 1.62,
    /** Added to the multiplier on every ore source, taps included. */
    multPerLevel: 0.12,
  },
} as const

export const upgradeOrder = ['drill', 'drone', 'refinery', 'overclock', 'catalyst', 'core'] as const

export type UpgradeId = (typeof upgradeOrder)[number]

export const upgrades: Record<
  UpgradeId,
  { name: string; blurb: string; currency: 'ore' | 'credits' }
> = {
  drill: {
    name: 'Drill bit',
    blurb: 'Tempers the cutting head. Every tap bites deeper.',
    currency: 'ore',
  },
  drone: {
    name: 'Survey drones',
    blurb: 'Autonomous cutters. They keep mining while the claim is closed.',
    currency: 'ore',
  },
  refinery: {
    name: 'Refinery',
    blurb: 'Burns ore into credits for new claims and colony works.',
    currency: 'ore',
  },
  overclock: {
    name: 'Overclock',
    blurb: 'Pushes drone motors past their rated heat. Raise it before you leave.',
    currency: 'credits',
  },
  catalyst: {
    name: 'Catalyst mesh',
    blurb: 'A hotter crack. More credits from every gram the refinery burns.',
    currency: 'credits',
  },
  core: {
    name: 'Colony core',
    blurb: 'Shared power for the claim. Lifts every gram you cut, taps included.',
    currency: 'credits',
  },
}

export const bodies = [
  {
    id: 'ceres',
    name: 'Ceres Shard',
    sector: 'Inner belt',
    yield: 1,
    cost: 0,
    hue: 32,
    blurb: 'A fractured chip close to home. Poor rock, but the claim is yours.',
  },
  {
    id: 'vesta',
    name: 'Vesta Drift',
    sector: 'Vesta family',
    yield: 4,
    cost: 20,
    hue: 8,
    blurb: 'Iron-rich rubble. The seam actually goes somewhere.',
  },
  {
    id: 'pallas',
    name: 'Pallas Vein',
    sector: 'Mid belt',
    yield: 15,
    cost: 450,
    hue: 205,
    blurb: 'Nickel and bright metal. The drills change pitch down here.',
  },
  {
    id: 'eros',
    name: 'Eros Foundry',
    sector: 'Near-Earth',
    yield: 55,
    cost: 9000,
    hue: 18,
    blurb: 'A worked world. Factory heat is still trapped in the rock.',
  },
] as const

export type BodyId = (typeof bodies)[number]['id']
