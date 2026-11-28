import { describe, expect, it } from 'vitest'
import { decode, encode } from '../src/game/save.ts'
import { createInitial } from '../src/game/state.ts'

const NOW = 1_700_000_000_000

describe('save file', () => {
  it('round-trips a claim', () => {
    const state = createInitial(NOW)
    state.ore = 12.5
    state.levels.drone = 3
    state.unlocked = ['ceres', 'vesta']
    state.activeBody = 'vesta'
    state.log = ['Rig parked on Vesta Drift.']
    const again = decode(encode(state), NOW)
    expect(again?.ore).toBe(12.5)
    expect(again?.levels.drone).toBe(3)
    expect(again?.levels.core).toBe(0)
    expect(again?.activeBody).toBe('vesta')
    expect(again?.log).toEqual(['Rig parked on Vesta Drift.'])
  })

  it('fills upgrade levels that an older save does not know about', () => {
    const state = createInitial(NOW)
    const data = JSON.parse(encode(state)) as { levels: Record<string, number> }
    delete data.levels.core
    data.levels.drill = 4
    const again = decode(JSON.stringify(data), NOW)
    expect(again?.levels.drill).toBe(4)
    expect(again?.levels.core).toBe(0)
  })

  it('rejects garbage and saves from a newer version', () => {
    expect(decode('nope', NOW)).toBeNull()
    expect(decode('{"version":99,"ore":1,"credits":1}', NOW)).toBeNull()
    expect(decode('{"version":1}', NOW)).toBeNull()
  })

  it('migrates a version 1 claim and keeps its ore', () => {
    const raw = JSON.stringify({
      version: 1,
      ore: 40,
      credits: 3,
      totalOre: 40,
      totalCredits: 3,
      taps: 12,
      lastTick: NOW,
      activeBody: 'ceres',
      unlocked: ['ceres'],
      levels: { drill: 1, drone: 0, refinery: 0, overclock: 0, catalyst: 0, core: 0 },
      pending: null,
      log: [],
    })
    const again = decode(raw, NOW)
    expect(again?.ore).toBe(40)
    expect(again?.version).toBe(2)
    expect(again?.embers).toBe(0)
    expect(again?.crew.mira).toBe(0)
    expect(again?.achievements).toEqual([])
    expect(again?.runCredits).toBe(3)
  })

  it('ignores a last tick that is far in the future', () => {
    const state = createInitial(NOW)
    const data = JSON.parse(encode(state)) as { lastTick: number }
    data.lastTick = NOW + 10 * 86_400_000
    const again = decode(JSON.stringify(data), NOW)
    expect(again?.lastTick).toBe(NOW)
  })
})
