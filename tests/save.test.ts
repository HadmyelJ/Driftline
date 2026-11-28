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
    expect(decode('{"version":2,"ore":1,"credits":1}', NOW)).toBeNull()
    expect(decode('{"version":1}', NOW)).toBeNull()
  })

  it('ignores a last tick that is far in the future', () => {
    const state = createInitial(NOW)
    const data = JSON.parse(encode(state)) as { lastTick: number }
    data.lastTick = NOW + 10 * 86_400_000
    const again = decode(JSON.stringify(data), NOW)
    expect(again?.lastTick).toBe(NOW)
  })
})
