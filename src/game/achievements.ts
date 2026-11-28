import { achievementOrder, achievements, type AchievementId, type BodyId } from '../config/balance.ts'
import { pushLog } from './log.ts'
import type { GameState } from './types.ts'

function met(state: GameState, id: AchievementId): boolean {
  switch (id) {
    case 'first-tap':
      return state.taps >= 1
    case 'tap-100':
      return state.taps >= 100
    case 'tap-1000':
      return state.taps >= 1_000
    case 'first-drone':
      return state.levels.drone >= 1
    case 'fleet-25':
      return state.levels.drone >= 25
    case 'refinery':
      return state.levels.refinery >= 1
    case 'vesta':
      return state.unlocked.includes('vesta')
    case 'pallas':
      return state.unlocked.includes('pallas')
    case 'eros':
      return state.unlocked.includes('eros')
    case 'hygiea':
      return state.unlocked.includes('hygiea')
    case 'europa':
      return state.unlocked.includes('europa')
    case 'triton':
      return state.unlocked.includes('triton')
    case 'first-crew':
      return Object.values(state.crew).some((level) => level > 0)
    case 'first-event':
      return state.achievements.includes('first-event')
    case 'streak-3':
      return state.login.streak >= 3
    case 'first-prestige':
      return state.prestiges >= 1
    case 'embers-10':
      return state.embers >= 10
    case 'offline-haul':
      return state.pending !== null || state.achievements.includes('offline-haul')
    default: {
      const never: never = id
      return never
    }
  }
}

/** Marks newly finished badges and pays their one-time reward. Returns the new ids. */
export function syncAchievements(state: GameState): AchievementId[] {
  const fresh: AchievementId[] = []
  for (const id of achievementOrder) {
    if (state.achievements.includes(id)) continue
    if (id === 'first-event') continue
    if (id === 'offline-haul') {
      if (!state.pending) continue
    } else if (!met(state, id)) continue
    state.achievements.push(id)
    const reward = achievements[id]
    state.ore += reward.ore
    state.totalOre += reward.ore
    state.credits += reward.credits
    state.totalCredits += reward.credits
    state.runCredits += reward.credits
    state.embers += reward.embers
    pushLog(state, `Badge: ${reward.name}.`)
    fresh.push(id)
  }
  return fresh
}

export function noteEventSeen(state: GameState) {
  if (state.achievements.includes('first-event')) return
  state.achievements.push('first-event')
  const reward = achievements['first-event']
  state.ore += reward.ore
  state.totalOre += reward.ore
  pushLog(state, `Badge: ${reward.name}.`)
}

export function knownAchievement(id: string): id is AchievementId {
  return (achievementOrder as readonly string[]).includes(id)
}

export function bodyUnlocked(state: GameState, id: BodyId): boolean {
  return state.unlocked.includes(id)
}
