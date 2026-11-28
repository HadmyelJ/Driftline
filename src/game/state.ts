import { bodies, logLimit, SAVE_VERSION, upgradeOrder } from '../config/balance.ts'
import type { GameState, UpgradeId } from './types.ts'

export function emptyLevels(): Record<UpgradeId, number> {
  const levels = {} as Record<UpgradeId, number>
  for (const id of upgradeOrder) levels[id] = 0
  return levels
}

export function createInitial(now: number): GameState {
  return {
    version: SAVE_VERSION,
    ore: 0,
    credits: 0,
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
    pending: null,
    log: ['Claim filed in the Ashbelt. The shard is cold.'].slice(0, logLimit),
  }
}
