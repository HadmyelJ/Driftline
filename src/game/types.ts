import type { BodyId, UpgradeId } from '../config/balance.ts'

export type { BodyId, UpgradeId }

export type Currency = 'ore' | 'credits'

/** What the welcome-back card is remembering. Resources are already in the hold. */
export interface OfflinePending {
  awayMs: number
  countedMs: number
  produced: number
  cracked: number
  credits: number
  capped: boolean
}

/**
 * The whole claim. This object is what localStorage stores.
 * Pass it into the functions in economy.ts. Don't recompute prices in the UI.
 */
export interface GameState {
  version: number
  ore: number
  credits: number
  totalOre: number
  totalCredits: number
  oreCracked: number
  taps: number
  totalMs: number
  createdAt: number
  lastTick: number
  activeBody: BodyId
  unlocked: BodyId[]
  levels: Record<UpgradeId, number>
  pending: OfflinePending | null
  log: string[]
}

export interface Projection {
  /** Ore drones dug during the window, before the refinery. */
  produced: number
  /** Ore the refinery actually burned. */
  cracked: number
  credits: number
  /** Change in the hold. Negative when the refinery outruns the drones. */
  netOre: number
}

export interface Flow {
  /** Signed ore change per second. Negative means the hold is being drawn down. */
  ore: number
  credits: number
  /** What drones are digging right now. */
  supply: number
  /** What the refinery wants to burn. */
  demand: number
}

export interface Goal {
  type: 'upgrade' | 'body'
  id: UpgradeId | BodyId
  label: string
  cost: number
  have: number
  currency: Currency
}
