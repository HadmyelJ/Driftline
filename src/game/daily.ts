import { login, loginRewards } from '../config/balance.ts'
import { pushLog } from './log.ts'
import type { GameState } from './types.ts'

export function utcDay(ms: number): number {
  return Math.floor(ms / 86_400_000)
}

export function loginDue(state: GameState, now: number): boolean {
  return state.login.claimedDay !== utcDay(now)
}

/** Updates the streak for a new UTC day. Returns true when today's gift is still unclaimed. */
export function refreshLogin(state: GameState, now: number): boolean {
  const today = utcDay(now)
  if (state.login.lastDay !== today) {
    state.login.streak = state.login.lastDay === today - 1 ? state.login.streak + 1 : 1
    state.login.lastDay = today
  }
  if (state.login.streak < 1) state.login.streak = 1
  return loginDue(state, now)
}

export function loginRewardPreview(streak: number): { ore: number; credits: number; embers: number } {
  const day = Math.max(1, streak)
  const row = loginRewards[(day - 1) % loginRewards.length] ?? loginRewards[0]
  const mult = 1 + Math.min(20, day - 1) * login.streakBonus
  return {
    ore: row.ore * mult,
    credits: row.credits * mult,
    embers: row.embers,
  }
}

export function claimLogin(state: GameState, now: number): boolean {
  if (!loginDue(state, now)) return false
  if (state.login.streak < 1) state.login.streak = 1
  const gift = loginRewardPreview(state.login.streak)
  state.ore += gift.ore
  state.totalOre += gift.ore
  state.credits += gift.credits
  state.totalCredits += gift.credits
  state.runCredits += gift.credits
  state.embers += gift.embers
  state.login.claimedDay = utcDay(now)
  pushLog(state, `Day ${state.login.streak} on the claim. The locker was stocked.`)
  return true
}
