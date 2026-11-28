import { bodies, crewOrder, logLimit, SAVE_VERSION, upgradeOrder } from '../config/balance.ts'
import type { CrewId, GameState, Settings, UpgradeId } from './types.ts'

export function emptyLevels(): Record<UpgradeId, number> {
  const levels = {} as Record<UpgradeId, number>
  for (const id of upgradeOrder) levels[id] = 0
  return levels
}

export function emptyCrew(): Record<CrewId, number> {
  const crew = {} as Record<CrewId, number>
  for (const id of crewOrder) crew[id] = 0
  return crew
}

export function defaultSettings(): Settings {
  return { muted: false, sfx: 0.55, music: 0.28 }
}

export function createInitial(now: number): GameState {
  return {
    version: SAVE_VERSION,
    ore: 0,
    credits: 0,
    runCredits: 0,
    embers: 0,
    prestiges: 0,
    totalOre: 0,
    totalCredits: 0,
    oreCracked: 0,
    taps: 0,
    totalMs: 0,
    createdAt: now,
    lastTick: now,
    activeBody: bodies[0].id,
    unlocked: [bodies[0].id],
    levels: emptyLevels(),
    crew: emptyCrew(),
    achievements: [],
    event: null,
    nextEventAt: now + 75_000,
    login: { streak: 0, lastDay: 0, claimedDay: 0 },
    settings: defaultSettings(),
    pending: null,
    log: ['Claim filed in the Ashbelt. The shard is cold.'].slice(0, logLimit),
  }
}
