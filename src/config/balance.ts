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
/** Version 2 adds embers, crew, events, achievements, and login. Version 1 saves still load. */
export const SAVE_VERSION = 2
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
  {
    id: 'hygiea',
    name: 'Hygiea Shelf',
    sector: 'Outer belt',
    yield: 180,
    cost: 85_000,
    hue: 152,
    blurb: 'A dark shelf past the familiar families. The sun is a smaller lamp.',
  },
  {
    id: 'interamnia',
    name: 'Interamnia',
    sector: 'Outer belt',
    yield: 700,
    cost: 900_000,
    hue: 262,
    blurb: 'Ancient carbon rock. The drones come back the color of ink.',
  },
  {
    id: 'europa',
    name: 'Europa Rift',
    sector: 'Jupiter',
    yield: 2_800,
    cost: 12_000_000,
    hue: 188,
    blurb: 'Ice split over a black ocean. The drills sing in the cold.',
  },
  {
    id: 'io',
    name: 'Io Caldera',
    sector: 'Jupiter',
    yield: 11_000,
    cost: 160_000_000,
    hue: 16,
    blurb: 'Sulfur plains and open vents. The claim smells like a struck match.',
  },
  {
    id: 'titan',
    name: 'Titan Shore',
    sector: 'Saturn',
    yield: 45_000,
    cost: 2_400_000_000,
    hue: 38,
    blurb: 'A dune coast under orange haze. Credits come off the ice in sheets.',
  },
  {
    id: 'triton',
    name: 'Triton Dark',
    sector: 'Neptune',
    yield: 180_000,
    cost: 40_000_000_000,
    hue: 218,
    blurb: 'The last bright rock before the dark. Nitrogen frost, and a long way home.',
  },
] as const

export type BodyId = (typeof bodies)[number]['id']

/** Embers survive a rebirth. They are spent only as a permanent multiplier. */
export const prestige = {
  /** Credits minted this run before the first ember appears. */
  minCredits: 2_500,
  /** ember gain = floor((runCredits / minCredits) ** exponent) */
  exponent: 0.42,
  /** Each ember multiplies all ore (taps and drones). */
  orePerEmber: 0.12,
  /** Each ember multiplies credits minted per ore. */
  creditPerEmber: 0.06,
} as const

export const crewOrder = ['mira', 'jun', 'imani', 'soren'] as const
export type CrewId = (typeof crewOrder)[number]

export const crew: Record<
  CrewId,
  {
    name: string
    role: string
    blurb: string
    baseCost: number
    costGrowth: number
    perLevel: number
  }
> = {
  mira: {
    name: 'Mira Voss',
    role: 'Tap lead',
    blurb: 'Calls the bite. Every rank makes a tap cut deeper.',
    baseCost: 35,
    costGrowth: 1.85,
    perLevel: 0.12,
  },
  jun: {
    name: 'Jun Park',
    role: 'Drone chief',
    blurb: 'Keeps the fleet in the seam. Every rank lifts drone output.',
    baseCost: 60,
    costGrowth: 1.8,
    perLevel: 0.1,
  },
  imani: {
    name: 'Imani Okonkwo',
    role: 'Refinery lead',
    blurb: 'Runs the crack hotter. Every rank adds credits per ore.',
    baseCost: 90,
    costGrowth: 1.78,
    perLevel: 0.025,
  },
  soren: {
    name: 'Soren Hale',
    role: 'Cartographer',
    blurb: 'Reads weather. Events hit harder and last longer.',
    baseCost: 150,
    costGrowth: 1.75,
    perLevel: 0.15,
  },
}

export const eventOrder = ['meteor', 'vein', 'flare'] as const
export type EventId = (typeof eventOrder)[number]

export const events = {
  /** No roll until the claim has been open this long. */
  firstAfterMs: 75_000,
  /** Chance to start one when the cooldown has elapsed. */
  chance: 0.55,
  /** Wait this long after a miss before rolling again. */
  retryMs: 45_000,
  /** Quiet time after an event ends. */
  cooldownMs: 90_000,
} as const

export const eventCatalog: Record<
  EventId,
  { name: string; blurb: string; durationMs: number; tap: number; drone: number; credit: number }
> = {
  meteor: {
    name: 'Meteor shower',
    blurb: 'Soft debris. Taps bite much harder for a short while.',
    durationMs: 42_000,
    tap: 3,
    drone: 1,
    credit: 1,
  },
  vein: {
    name: 'Rich vein',
    blurb: 'The drones found a bright seam. Their haul jumps.',
    durationMs: 50_000,
    tap: 1,
    drone: 2.5,
    credit: 1,
  },
  flare: {
    name: 'Solar flare',
    blurb: 'The whole claim runs hot. Ore and credits both surge.',
    durationMs: 36_000,
    tap: 2,
    drone: 2,
    credit: 1.6,
  },
}

export const login = {
  /** Extra reward fraction per streak day after the first, capped in code at 20 days. */
  streakBonus: 0.08,
} as const

/** One row per streak day, then the list repeats. */
export const loginRewards = [
  { ore: 40, credits: 0, embers: 0 },
  { ore: 100, credits: 0, embers: 0 },
  { ore: 0, credits: 12, embers: 0 },
  { ore: 350, credits: 0, embers: 0 },
  { ore: 0, credits: 50, embers: 0 },
  { ore: 0, credits: 120, embers: 0 },
  { ore: 0, credits: 0, embers: 1 },
] as const

export const achievementOrder = [
  'first-tap',
  'tap-100',
  'tap-1000',
  'first-drone',
  'fleet-25',
  'refinery',
  'vesta',
  'pallas',
  'eros',
  'hygiea',
  'europa',
  'triton',
  'first-crew',
  'first-event',
  'streak-3',
  'first-prestige',
  'embers-10',
  'offline-haul',
] as const

export type AchievementId = (typeof achievementOrder)[number]

export const achievements: Record<
  AchievementId,
  { name: string; blurb: string; ore: number; credits: number; embers: number }
> = {
  'first-tap': { name: 'First cut', blurb: 'Tap the shard once.', ore: 20, credits: 0, embers: 0 },
  'tap-100': { name: 'Hundred bites', blurb: 'Tap 100 times.', ore: 80, credits: 0, embers: 0 },
  'tap-1000': { name: 'Steady hand', blurb: 'Tap 1,000 times.', ore: 0, credits: 25, embers: 0 },
  'first-drone': { name: 'Uncrewed', blurb: 'Launch a survey drone.', ore: 40, credits: 0, embers: 0 },
  'fleet-25': { name: 'Small fleet', blurb: 'Keep 25 drones aloft.', ore: 0, credits: 40, embers: 0 },
  refinery: { name: 'First fire', blurb: 'Light the refinery.', ore: 0, credits: 15, embers: 0 },
  vesta: { name: 'Second claim', blurb: 'Open Vesta Drift.', ore: 0, credits: 30, embers: 0 },
  pallas: { name: 'Mid-belt', blurb: 'Open Pallas Vein.', ore: 0, credits: 250, embers: 0 },
  eros: { name: 'Foundry light', blurb: 'Open Eros Foundry.', ore: 0, credits: 2_000, embers: 0 },
  hygiea: { name: 'Outer dark', blurb: 'Open Hygiea Shelf.', ore: 0, credits: 0, embers: 1 },
  europa: { name: 'Jovian', blurb: 'Open Europa Rift.', ore: 0, credits: 0, embers: 2 },
  triton: { name: 'The far shore', blurb: 'Open Triton Dark.', ore: 0, credits: 0, embers: 5 },
  'first-crew': { name: 'Signed on', blurb: 'Hire any crew member.', ore: 0, credits: 20, embers: 0 },
  'first-event': { name: 'Weather eye', blurb: 'See a random event through.', ore: 150, credits: 0, embers: 0 },
  'streak-3': { name: 'Three mornings', blurb: 'Hold a 3-day login streak.', ore: 0, credits: 40, embers: 0 },
  'first-prestige': { name: 'Rekindled', blurb: 'Rebirth the claim once.', ore: 0, credits: 0, embers: 1 },
  'embers-10': { name: 'Banked heat', blurb: 'Hold 10 embers.', ore: 0, credits: 0, embers: 2 },
  'offline-haul': { name: 'Night shift', blurb: 'Collect an unmanned haul.', ore: 0, credits: 20, embers: 0 },
}
