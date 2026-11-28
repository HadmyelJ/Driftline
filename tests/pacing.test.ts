import { describe, expect, it } from 'vitest'
import { bodies } from '../src/config/balance.ts'
import {
  applyProjection,
  canAfford,
  mine,
  nextGoal,
  project,
  tryBuy,
  tryUnlock,
} from '../src/game/economy.ts'
import { catchUp } from '../src/game/offline.ts'
import { createInitial } from '../src/game/state.ts'
import type { GameState, UpgradeId } from '../src/game/types.ts'

/**
 * A focused player: buy the highlighted goal when it is affordable,
 * otherwise reinvest ore. Credits are saved for the next claim.
 * This is the check that balance.ts still finishes a first session.
 */
function buySomething(state: GameState): boolean {
  const goal = nextGoal(state)
  if (goal.have + 1e-6 >= goal.cost) {
    if (goal.type === 'body') return tryUnlock(state, goal.id as (typeof bodies)[number]['id'])
    return tryBuy(state, goal.id as UpgradeId)
  }
  const order: UpgradeId[] =
    state.levels.refinery === 0
      ? ['drone', 'drill', 'refinery']
      : ['drone', 'refinery', 'drill', 'overclock', 'catalyst', 'core']
  const savingForClaim = goal.type === 'body'
  for (const id of order) {
    if (savingForClaim && (id === 'core' || id === 'catalyst' || id === 'overclock')) continue
    if (canAfford(state, id)) return tryBuy(state, id)
  }
  return false
}

function play(seconds: number, tapsPerSecond: number) {
  const state = createInitial(0)
  const marks: Record<string, number> = {}
  const note = (key: string, when: boolean, second: number) => {
    if (when && marks[key] === undefined) marks[key] = second
  }
  for (let second = 1; second <= seconds; second += 1) {
    const taps = Math.floor(tapsPerSecond)
    for (let i = 0; i < taps; i += 1) mine(state)
    applyProjection(state, project(state, 1))
    for (let n = 0; n < 8 && buySomething(state); n += 1) {
      /* keep spending what this second earned */
    }
    note('drill', state.levels.drill >= 1, second)
    note('drone', state.levels.drone >= 1, second)
    note('refinery', state.levels.refinery >= 1, second)
    note('vesta', state.unlocked.includes('vesta'), second)
    note('pallas', state.unlocked.includes('pallas'), second)
    note('eros', state.unlocked.includes('eros'), second)
    note('hygiea', state.unlocked.includes('hygiea'), second)
  }
  return { state, marks }
}

describe('first session', () => {
  it('a steady finger reaches Vesta, and a longer sitting can see Pallas', () => {
    const session = play(20 * 60, 2)
    const lines = [
      `drill ${session.marks.drill ?? '—'}s`,
      `drone ${session.marks.drone ?? '—'}s`,
      `refinery ${session.marks.refinery ?? '—'}s`,
      `vesta ${session.marks.vesta ?? '—'}s`,
      `pallas ${session.marks.pallas ?? '—'}s`,
      `eros ${session.marks.eros ?? '—'}s`,
      `ore ${session.state.ore.toFixed(1)}`,
      `credits ${session.state.credits.toFixed(1)}`,
      `drones ${session.state.levels.drone}`,
      `refinery ${session.state.levels.refinery}`,
    ]
    console.log(lines.join(' | '))
    expect(session.marks.drill).toBeLessThan(20)
    expect(session.marks.drone).toBeLessThan(60)
    expect(session.marks.refinery).toBeLessThan(180)
    expect(session.marks.vesta).toBeLessThan(8 * 60)
    expect(session.marks.pallas).toBeLessThan(20 * 60)
  })

  it('eight hours away after a short setup is worth coming back for', () => {
    const session = play(3 * 60, 2)
    const before = session.state.credits
    session.state.lastTick = 0
    catchUp(session.state, 8 * 3_600_000)
    console.log(
      `offline credits +${(session.state.credits - before).toFixed(1)} ore ${session.state.ore.toFixed(1)}`,
    )
    expect(session.state.pending).not.toBeNull()
    expect((session.state.pending?.credits ?? 0) + (session.state.pending?.produced ?? 0)).toBeGreaterThan(1)
  })
})
