/**
 * Time away from the claim.
 * catchUp() is the only place the 8 hour cap is applied.
 * project() itself will simulate as many seconds as you hand it.
 */
import { offlineNotable, timing } from '../config/balance.ts'
import { applyProjection, project } from './economy.ts'
import { expireEvent } from './events.ts'
import type { GameState } from './types.ts'

export function catchUp(state: GameState, now: number) {
  expireEvent(state, now)
  const away = now - state.lastTick
  if (away < timing.skipGapsUnderMs) {
    state.lastTick = now
    return
  }

  const capMs = timing.offlineCapHours * 3_600_000
  const counted = Math.min(away, capMs)
  const projection = project(state, counted / 1000)
  applyProjection(state, projection)
  state.totalMs += counted
  state.lastTick = now

  const notable =
    projection.produced >= offlineNotable.ore || projection.credits >= offlineNotable.credits
  if (away < timing.welcomeAfterSeconds * 1000 || !notable) return

  const piece = {
    awayMs: away,
    countedMs: counted,
    produced: projection.produced,
    cracked: projection.cracked,
    credits: projection.credits,
    capped: away > capMs + 1500,
  }
  if (!state.pending) {
    state.pending = piece
    return
  }
  state.pending = {
    awayMs: state.pending.awayMs + piece.awayMs,
    countedMs: state.pending.countedMs + piece.countedMs,
    produced: state.pending.produced + piece.produced,
    cracked: state.pending.cracked + piece.cracked,
    credits: state.pending.credits + piece.credits,
    capped: state.pending.capped || piece.capped,
  }
}
