import { describe, expect, it } from 'vitest'
import { maybeRollEvent } from '../src/game/events.ts'
import { hireCrew } from '../src/game/crew.ts'
import { claimLogin, refreshLogin, utcDay } from '../src/game/daily.ts'
import { orePerTap } from '../src/game/economy.ts'
import { emberPreview, rebirth } from '../src/game/prestige.ts'
import { syncAchievements } from '../src/game/achievements.ts'
import { createInitial } from '../src/game/state.ts'

const NOW = 1_700_000_000_000

describe('rebirth', () => {
  it('pays nothing until the run has minted enough credits', () => {
    expect(emberPreview(100)).toBe(0)
    expect(emberPreview(2_500)).toBe(1)
    expect(emberPreview(100_000)).toBeGreaterThan(1)
  })

  it('clears the run and keeps embers, badges, and the streak', () => {
    const state = createInitial(NOW)
    state.runCredits = 20_000
    state.levels.drone = 4
    state.unlocked.push('vesta')
    state.achievements.push('first-tap')
    state.login.streak = 4
    expect(rebirth(state, NOW)).toBe(true)
    expect(state.levels.drone).toBe(0)
    expect(state.unlocked).toEqual(['ceres'])
    expect(state.embers).toBe(emberPreview(20_000))
    expect(state.prestiges).toBe(1)
    expect(state.achievements).toContain('first-tap')
    expect(state.login.streak).toBe(4)
    expect(state.runCredits).toBe(0)
    expect(orePerTap(state)).toBeGreaterThan(1)
  })
})

describe('crew, events, and the locker', () => {
  it('hires Mira and makes taps heavier', () => {
    const state = createInitial(NOW)
    state.credits = 35
    const before = orePerTap(state)
    expect(hireCrew(state, 'mira')).toBe(true)
    expect(state.crew.mira).toBe(1)
    expect(orePerTap(state)).toBeGreaterThan(before)
  })

  it('starts a meteor shower when the roll says so', () => {
    const state = createInitial(NOW)
    state.totalMs = 80_000
    state.nextEventAt = NOW
    const rolls = [0.1, 0]
    expect(maybeRollEvent(state, NOW, () => rolls.shift() ?? 0)).toBe(true)
    expect(state.event?.id).toBe('meteor')
    expect(orePerTap(state)).toBeGreaterThan(2)
  })

  it('advances a streak and pays today once', () => {
    const state = createInitial(NOW - 86_400_000)
    state.login = { streak: 2, lastDay: utcDay(NOW) - 1, claimedDay: utcDay(NOW) - 1 }
    expect(refreshLogin(state, NOW)).toBe(true)
    expect(state.login.streak).toBe(3)
    expect(claimLogin(state, NOW)).toBe(true)
    expect(claimLogin(state, NOW)).toBe(false)
  })

  it('grants the first-cut badge once', () => {
    const state = createInitial(NOW)
    state.taps = 1
    expect(syncAchievements(state)).toContain('first-tap')
    expect(syncAchievements(state)).toEqual([])
    expect(state.ore).toBeGreaterThan(0)
  })
})
