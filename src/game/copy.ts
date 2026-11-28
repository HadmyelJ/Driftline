/**
 * Short lines for the cards. The numbers come from economy.ts.
 * Wording lives here so a formula change and its sentence stay apart.
 */
import { upgrades, type UpgradeId } from '../config/balance.ts'
import {
  coreMult,
  creditsPerOre,
  flowPerSec,
  orePerTap,
  oreProductionPerSec,
  overclockMult,
  refineryDemandPerSec,
  theoreticalCreditsPerSec,
  upgradeCost,
} from './economy.ts'
import { formatNumber, formatRate } from './format.ts'
import type { GameState } from './types.ts'

function bumped(state: GameState, id: UpgradeId): GameState {
  return { ...state, levels: { ...state.levels, [id]: state.levels[id] + 1 } }
}

export function levelLabel(id: UpgradeId, level: number): string {
  switch (id) {
    case 'drill':
      return `Mk ${level + 1}`
    case 'drone':
      if (level === 0) return 'None aloft'
      return level === 1 ? '1 aloft' : `${level} aloft`
    case 'refinery':
      return level === 0 ? 'Not built' : `Line ${level}`
    default:
      return level === 0 ? 'Rank 0' : `Rank ${level}`
  }
}

export function upgradeEffect(state: GameState, id: UpgradeId): string {
  const next = bumped(state, id)
  switch (id) {
    case 'drill':
      return `${formatNumber(orePerTap(state))} ore/tap → ${formatNumber(orePerTap(next))}`
    case 'drone':
      return `Fleet ${formatRate(oreProductionPerSec(state))} → ${formatRate(oreProductionPerSec(next))}`
    case 'refinery':
      if (state.levels.refinery === 0) {
        return `Will burn ${formatRate(refineryDemandPerSec(next))} into about ${formatRate(theoreticalCreditsPerSec(next))}`
      }
      return `Capacity ${formatRate(theoreticalCreditsPerSec(state))} → ${formatRate(theoreticalCreditsPerSec(next))}`
    case 'overclock':
      return `Drones ×${overclockMult(state.levels.overclock).toFixed(2)} → ×${overclockMult(next.levels.overclock).toFixed(2)}`
    case 'catalyst':
      return `${creditsPerOre(state).toFixed(2)} credits/ore → ${creditsPerOre(next).toFixed(2)}`
    case 'core':
      return `All ore ×${coreMult(state.levels.core).toFixed(2)} → ×${coreMult(next.levels.core).toFixed(2)}`
    default: {
      const never: never = id
      return never
    }
  }
}

export function statusLine(state: GameState): string {
  if (state.taps === 0 && state.totalOre === 0) {
    return 'Tap the shard. The seam is cold, but it will give.'
  }
  const flow = flowPerSec(state)
  if (state.levels.refinery > 0 && state.ore <= 0.0001 && flow.supply < flow.demand) {
    return 'Refinery is starved. It can only crack what the drones haul.'
  }
  if (state.levels.refinery > 0 && flow.ore < -0.001) return 'Refinery is drawing down the hold.'
  if (state.levels.refinery > 0) return 'Refinery is cracking ore into credits.'
  if (state.levels.drone > 0) return 'Drones are on the seam. They keep cutting if you leave.'
  if (state.levels.drill > 0) return 'Drill is tempered. A drone would keep working while you are away.'
  return 'Keep tapping, or temper the drill so each hit matters more.'
}

export function costLabel(state: GameState, id: UpgradeId): { cost: string; cur: string; locked: boolean } {
  if (upgrades[id].currency === 'credits' && state.levels.refinery <= 0) {
    return { cost: 'Locked', cur: 'Refinery', locked: true }
  }
  return {
    cost: formatNumber(upgradeCost(id, state.levels[id])),
    cur: upgrades[id].currency === 'ore' ? 'Ore' : 'Credits',
    locked: false,
  }
}
