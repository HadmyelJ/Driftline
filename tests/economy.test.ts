import { describe, expect, it } from 'vitest'
import { curves } from '../src/config/balance.ts'
import {
  canAfford,
  creditsPerOre,
  flowPerSec,
  mine,
  nextGoal,
  orePerTap,
  oreProductionPerSec,
  park,
  project,
  refineryDemandPerSec,
  tryBuy,
  tryUnlock,
} from '../src/game/economy.ts'
import { catchUp } from '../src/game/offline.ts'
import { createInitial } from '../src/game/state.ts'

const NOW = 1_700_000_000_000

describe('mining and purchases', () => {
  it('starts by pointing at the drill, then the drone, then the refinery', () => {
    const state = createInitial(NOW)
    expect(nextGoal(state).id).toBe('drill')
    expect(orePerTap(state)).toBe(curves.drill.baseOre)
    state.ore = curves.drill.baseCost
    expect(tryBuy(state, 'drill')).toBe(true)
    expect(state.levels.drill).toBe(1)
    expect(state.ore).toBe(0)
    expect(orePerTap(state)).toBeCloseTo(curves.drill.baseOre * curves.drill.perLevel)
    expect(nextGoal(state).id).toBe('drone')
    state.levels.drone = 1
    expect(nextGoal(state).id).toBe('refinery')
  })

  it('refuses a purchase the hold cannot cover', () => {
    const state = createInitial(NOW)
    state.ore = curves.drill.baseCost - 1
    expect(canAfford(state, 'drill')).toBe(false)
    expect(tryBuy(state, 'drill')).toBe(false)
  })

  it('locks credit works until the refinery exists', () => {
    const state = createInitial(NOW)
    state.credits = 10_000
    expect(canAfford(state, 'core')).toBe(false)
    expect(tryBuy(state, 'core')).toBe(false)
    state.levels.refinery = 1
    expect(tryBuy(state, 'core')).toBe(true)
  })

  it('opens a claim with credits and parks the rig there', () => {
    const state = createInitial(NOW)
    state.credits = 20
    expect(tryUnlock(state, 'vesta')).toBe(true)
    expect(state.activeBody).toBe('vesta')
    expect(state.credits).toBe(0)
    expect(orePerTap(state)).toBeCloseTo(4)
    state.credits = 0
    expect(park(state, 'ceres')).toBe(true)
    expect(state.activeBody).toBe('ceres')
  })

  it('adds tap ore on top of lifetime haul', () => {
    const state = createInitial(NOW)
    const gain = mine(state)
    expect(gain).toBe(1)
    expect(state.ore).toBe(1)
    expect(state.totalOre).toBe(1)
    expect(state.taps).toBe(1)
  })
})

describe('refinery over time', () => {
  it('does not mutate the claim while projecting', () => {
    const state = createInitial(NOW)
    state.levels.drone = 2
    state.ore = 5
    project(state, 10)
    expect(state.ore).toBe(5)
    expect(state.credits).toBe(0)
  })

  it('lets drones outrun a quiet refinery', () => {
    const state = createInitial(NOW)
    state.levels.drone = 20
    state.levels.refinery = 1
    const produced = oreProductionPerSec(state)
    const demand = refineryDemandPerSec(state)
    expect(produced).toBeGreaterThan(demand)
    const projection = project(state, 8)
    expect(projection.produced).toBeCloseTo(produced * 8)
    expect(projection.cracked).toBeCloseTo(demand * 8)
    expect(projection.netOre).toBeCloseTo((produced - demand) * 8)
    expect(projection.credits).toBeCloseTo(projection.cracked * creditsPerOre(state))
  })

  it('burns the hold, then only what drones still dig', () => {
    const state = createInitial(NOW)
    state.ore = 50
    state.levels.drone = 1
    state.levels.refinery = 4
    const produced = oreProductionPerSec(state)
    const demand = refineryDemandPerSec(state)
    expect(demand).toBeGreaterThan(produced)
    const seconds = 1000
    const projection = project(state, seconds)
    const timeToEmpty = state.ore / (demand - produced)
    const cracked = demand * timeToEmpty + produced * (seconds - timeToEmpty)
    expect(projection.netOre).toBeCloseTo(-state.ore)
    expect(projection.cracked).toBeCloseTo(cracked)
    expect(projection.credits).toBeCloseTo(cracked * creditsPerOre(state))
  })

  it('draws the hold down while ore remains', () => {
    const state = createInitial(NOW)
    state.levels.refinery = 1
    state.ore = 10
    const flow = flowPerSec(state)
    expect(flow.ore).toBeLessThan(0)
    expect(flow.credits).toBeGreaterThan(0)
  })
})

describe('time away', () => {
  it('banks drone ore and shows a summary after a long absence', () => {
    const state = createInitial(NOW - 2 * 3_600_000)
    state.levels.drone = 4
    catchUp(state, NOW)
    expect(state.pending).not.toBeNull()
    expect(state.pending?.countedMs).toBe(2 * 3_600_000)
    expect(state.ore).toBeCloseTo(oreProductionPerSec(state) * 2 * 3_600)
    expect(state.lastTick).toBe(NOW)
  })

  it('caps unmanned work at 8 hours', () => {
    const state = createInitial(NOW - 100 * 3_600_000)
    state.levels.drone = 1
    catchUp(state, NOW)
    expect(state.ore).toBeCloseTo(oreProductionPerSec(state) * 8 * 3_600)
    expect(state.pending?.capped).toBe(true)
    expect(state.pending?.countedMs).toBe(8 * 3_600_000)
  })

  it('applies a short gap without a summary', () => {
    const state = createInitial(NOW - 5_000)
    state.levels.drone = 5
    catchUp(state, NOW)
    expect(state.pending).toBeNull()
    expect(state.ore).toBeGreaterThan(0)
  })

  it('stays quiet when nothing was running', () => {
    const state = createInitial(NOW - 3_600_000)
    catchUp(state, NOW)
    expect(state.pending).toBeNull()
    expect(state.ore).toBe(0)
  })

  it('does not grant ore for a clock that jumped backward', () => {
    const state = createInitial(NOW + 10_000)
    state.levels.drone = 10
    catchUp(state, NOW)
    expect(state.ore).toBe(0)
    expect(state.lastTick).toBe(NOW)
  })
})
