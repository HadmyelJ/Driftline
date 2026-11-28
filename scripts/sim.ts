/**
 * Print how fast a focused player reaches each milestone.
 * Run with: npm run sim
 * The same assumptions are locked in tests/pacing.test.ts.
 */
import {
  applyProjection,
  canAfford,
  mine,
  nextGoal,
  project,
  tryBuy,
  tryUnlock,
} from '../src/game/economy.ts'
import { emberPreview } from '../src/game/prestige.ts'
import { createInitial } from '../src/game/state.ts'
import type { BodyId, GameState, UpgradeId } from '../src/game/types.ts'

function buySomething(state: GameState): boolean {
  const goal = nextGoal(state)
  if (goal.have + 1e-6 >= goal.cost) {
    if (goal.type === 'body') return tryUnlock(state, goal.id as BodyId)
    return tryBuy(state, goal.id as UpgradeId)
  }
  const order: UpgradeId[] =
    state.levels.refinery === 0
      ? ['drone', 'drill', 'refinery']
      : ['drone', 'refinery', 'drill', 'overclock', 'catalyst', 'core']
  for (const id of order) {
    if (goal.type === 'body' && (id === 'core' || id === 'catalyst' || id === 'overclock')) continue
    if (canAfford(state, id)) return tryBuy(state, id)
  }
  return false
}

const state = createInitial(0)
const marks: Record<string, string> = {}
const note = (key: string, when: boolean, second: number) => {
  if (when && marks[key] === undefined) marks[key] = `${Math.floor(second / 60)}m ${second % 60}s`
}

for (let second = 1; second <= 45 * 60; second += 1) {
  for (let i = 0; i < 2; i += 1) mine(state)
  applyProjection(state, project(state, 1))
  for (let n = 0; n < 8 && buySomething(state); n += 1) {
    /* spend what this second earned */
  }
  note('drill', state.levels.drill >= 1, second)
  note('drone', state.levels.drone >= 1, second)
  note('refinery', state.levels.refinery >= 1, second)
  note('vesta', state.unlocked.includes('vesta'), second)
  note('pallas', state.unlocked.includes('pallas'), second)
  note('eros', state.unlocked.includes('eros'), second)
  note('hygiea', state.unlocked.includes('hygiea'), second)
  note('interamnia', state.unlocked.includes('interamnia'), second)
  note('europa', state.unlocked.includes('europa'), second)
}

console.log('Focused player, 2 taps/second, buying the highlighted goal:')
for (const key of ['drill', 'drone', 'refinery', 'vesta', 'pallas', 'eros', 'hygiea', 'interamnia', 'europa']) {
  console.log(`  ${key.padEnd(12)} ${marks[key] ?? 'not in 45 min'}`)
}
console.log(
  `  after 45 min: ${state.levels.drone} drones, refinery line ${state.levels.refinery}, ${state.credits.toFixed(0)} credits, seam ${state.activeBody}, embers if rebirth ${emberPreview(state.runCredits)}`,
)
