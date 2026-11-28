import { prestige as curve } from '../config/balance.ts'
import { createInitial } from './state.ts'
import type { GameState } from './types.ts'

/** Embers waiting if the player rebirths right now. */
export function emberPreview(runCredits: number): number {
  if (!Number.isFinite(runCredits) || runCredits < curve.minCredits) return 0
  const raw = Math.pow(runCredits / curve.minCredits, curve.exponent)
  if (!Number.isFinite(raw)) return 0
  return Math.floor(raw)
}

export function oreEmberMult(embers: number): number {
  return 1 + Math.max(0, embers) * curve.orePerEmber
}

export function creditEmberMult(embers: number): number {
  return 1 + Math.max(0, embers) * curve.creditPerEmber
}

/**
 * Wipes the run and banks embers. Lifetime stats, badges, the login streak,
 * and audio settings stay. Returns false when the preview is still zero.
 */
export function rebirth(state: GameState, now: number): boolean {
  const gain = emberPreview(state.runCredits)
  if (gain < 1) return false
  const kept = {
    embers: state.embers + gain,
    prestiges: state.prestiges + 1,
    totalOre: state.totalOre,
    totalCredits: state.totalCredits,
    oreCracked: state.oreCracked,
    taps: state.taps,
    totalMs: state.totalMs,
    createdAt: state.createdAt,
    achievements: state.achievements,
    login: state.login,
    settings: state.settings,
  }
  const fresh = createInitial(now)
  Object.assign(state, fresh, kept)
  state.log = [`Rebirth ${kept.prestiges}. The belt kept ${gain} ember${gain === 1 ? '' : 's'}.`]
  return true
}
