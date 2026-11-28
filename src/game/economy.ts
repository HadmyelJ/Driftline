/**
 * Pure rules. Pass in a claim, get numbers or a changed claim back.
 * Nothing in this file touches the screen or localStorage.
 * The formulas are documented next to the numbers in src/config/balance.ts.
 */
import { bodies, curves, upgrades, type BodyId, type UpgradeId } from '../config/balance.ts'
import { imaniBonus, junMult, miraMult } from './crew.ts'
import { eventMods } from './events.ts'
import { pushLog } from './log.ts'
import { creditEmberMult, oreEmberMult } from './prestige.ts'
import type { Currency, Flow, GameState, Goal, Projection } from './types.ts'

const EMPTY: Projection = { produced: 0, cracked: 0, credits: 0, netOre: 0 }

export function bodyById(id: BodyId) {
  return bodies.find((body) => body.id === id) ?? bodies[0]
}

export function currencyOf(id: UpgradeId): Currency {
  return upgrades[id].currency
}

/** sqrt(yield). A ×4 seam mints twice the credits per ore burned. */
export function rockQuality(yieldValue: number): number {
  return Math.sqrt(Math.max(0, yieldValue))
}

export function coreMult(level: number): number {
  return 1 + level * curves.core.multPerLevel
}

export function overclockMult(level: number): number {
  return 1 + level * curves.overclock.multPerLevel
}

export function orePerTap(state: GameState): number {
  const body = bodyById(state.activeBody)
  const weather = eventMods(state)
  return (
    curves.drill.baseOre *
    Math.pow(curves.drill.perLevel, state.levels.drill) *
    body.yield *
    coreMult(state.levels.core) *
    oreEmberMult(state.embers) *
    miraMult(state.crew.mira ?? 0) *
    weather.tap
  )
}

export function oreProductionPerSec(state: GameState): number {
  const body = bodyById(state.activeBody)
  const weather = eventMods(state)
  const each =
    curves.drone.each *
    body.yield *
    coreMult(state.levels.core) *
    overclockMult(state.levels.overclock) *
    oreEmberMult(state.embers) *
    junMult(state.crew.jun ?? 0) *
    weather.drone
  return state.levels.drone * each
}

export function refineryDemandPerSec(state: GameState): number {
  const level = state.levels.refinery
  if (level <= 0) return 0
  return curves.refinery.baseOrePerSec * Math.pow(curves.refinery.rateGrowth, level - 1)
}

export function creditsPerOre(state: GameState): number {
  const ratio =
    curves.refinery.baseRatio +
    state.levels.catalyst * curves.catalyst.ratioPerLevel +
    imaniBonus(state.crew.imani ?? 0)
  const weather = eventMods(state)
  return ratio * rockQuality(bodyById(state.activeBody).yield) * creditEmberMult(state.embers) * weather.credit
}

/** Credits per second if the refinery is fully fed. */
export function theoreticalCreditsPerSec(state: GameState): number {
  return refineryDemandPerSec(state) * creditsPerOre(state)
}

export function flowPerSec(state: GameState): Flow {
  const supply = oreProductionPerSec(state)
  const demand = refineryDemandPerSec(state)
  if (demand <= 0) return { ore: supply, credits: 0, supply, demand }
  const burning = state.ore > 0.0001 ? demand : Math.min(demand, supply)
  return {
    ore: supply - burning,
    credits: burning * creditsPerOre(state),
    supply,
    demand,
  }
}

export function upgradeCost(id: UpgradeId, level: number): number {
  const curve = curves[id]
  const cost = curve.baseCost * Math.pow(curve.costGrowth, level)
  return Number.isFinite(cost) ? cost : Number.POSITIVE_INFINITY
}

export function isLocked(state: GameState, id: UpgradeId): boolean {
  return currencyOf(id) === 'credits' && state.levels.refinery <= 0
}

function canPay(amount: number, cost: number): boolean {
  return Number.isFinite(cost) && amount + 1e-6 >= cost
}

export function canAfford(state: GameState, id: UpgradeId): boolean {
  if (isLocked(state, id)) return false
  const cost = upgradeCost(id, state.levels[id])
  return currencyOf(id) === 'ore' ? canPay(state.ore, cost) : canPay(state.credits, cost)
}

function purchaseNote(id: UpgradeId, level: number): string {
  switch (id) {
    case 'drill':
      return `Drill tempered to Mk ${level + 1}.`
    case 'drone':
      return level === 1 ? 'First survey drone is on the seam.' : `${level} survey drones are aloft.`
    case 'refinery':
      return level === 1 ? 'Refinery lit. Ore can become credits.' : `Refinery expanded to line ${level}.`
    case 'overclock':
      return `Drone overclock raised to rank ${level}.`
    case 'catalyst':
      return `Catalyst mesh raised to rank ${level}.`
    case 'core':
      return `Colony core raised to rank ${level}.`
    default: {
      const never: never = id
      return never
    }
  }
}

export function mine(state: GameState): number {
  const gain = orePerTap(state)
  state.ore += gain
  state.totalOre += gain
  state.taps += 1
  return gain
}

export function tryBuy(state: GameState, id: UpgradeId): boolean {
  if (!canAfford(state, id)) return false
  const cost = upgradeCost(id, state.levels[id])
  if (currencyOf(id) === 'ore') state.ore = Math.max(0, state.ore - cost)
  else state.credits = Math.max(0, state.credits - cost)
  state.levels[id] += 1
  pushLog(state, purchaseNote(id, state.levels[id]))
  return true
}

export function tryUnlock(state: GameState, id: BodyId): boolean {
  const body = bodies.find((item) => item.id === id)
  if (!body || body.cost <= 0) return false
  if (state.unlocked.includes(id)) return false
  if (!canPay(state.credits, body.cost)) return false
  state.credits = Math.max(0, state.credits - body.cost)
  state.unlocked.push(id)
  state.activeBody = id
  pushLog(state, `Rig parked on ${body.name}. Seam ×${body.yield}.`)
  return true
}

export function park(state: GameState, id: BodyId): boolean {
  if (!state.unlocked.includes(id) || state.activeBody === id) return false
  state.activeBody = id
  pushLog(state, `Rig moved to ${bodyById(id).name}.`)
  return true
}

/**
 * Ore and credits over `seconds`, without changing `state`.
 * Drones add ore at rate P. The refinery burns ore at rate C when it can.
 * If the hold runs dry, it burns only what the drones are still digging.
 */
export function project(state: GameState, seconds: number): Projection {
  if (!Number.isFinite(seconds) || seconds <= 0) return EMPTY
  const producedRate = oreProductionPerSec(state)
  const demand = refineryDemandPerSec(state)
  const ratio = creditsPerOre(state)
  const stock = Math.max(0, state.ore)

  if (demand <= 0) {
    const produced = producedRate * seconds
    return { produced, cracked: 0, credits: 0, netOre: produced }
  }

  if (producedRate >= demand) {
    const cracked = demand * seconds
    return {
      produced: producedRate * seconds,
      cracked,
      credits: cracked * ratio,
      netOre: (producedRate - demand) * seconds,
    }
  }

  const drain = demand - producedRate
  const timeToEmpty = stock <= 0 ? 0 : stock / drain
  if (timeToEmpty >= seconds) {
    const cracked = demand * seconds
    return {
      produced: producedRate * seconds,
      cracked,
      credits: cracked * ratio,
      netOre: (producedRate - demand) * seconds,
    }
  }

  const after = seconds - timeToEmpty
  const cracked = demand * timeToEmpty + producedRate * after
  const produced = producedRate * seconds
  return {
    produced,
    cracked,
    credits: cracked * ratio,
    netOre: -stock,
  }
}

export function applyProjection(state: GameState, projection: Projection) {
  const nextOre = state.ore + projection.netOre
  state.ore = nextOre > 1e-8 && Number.isFinite(nextOre) ? Math.min(nextOre, 1e300) : 0
  state.credits = Math.min(1e300, state.credits + projection.credits)
  state.totalOre = Math.min(1e300, state.totalOre + projection.produced)
  state.totalCredits = Math.min(1e300, state.totalCredits + projection.credits)
  state.runCredits = Math.min(1e300, state.runCredits + projection.credits)
  state.oreCracked = Math.min(1e300, state.oreCracked + projection.cracked)
}

function upgradeGoal(state: GameState, id: UpgradeId, label: string): Goal {
  const currency = currencyOf(id)
  return {
    type: 'upgrade',
    id,
    label,
    cost: upgradeCost(id, state.levels[id]),
    have: currency === 'ore' ? state.ore : state.credits,
    currency,
  }
}

/** The one purchase the screen should point at. */
export function nextGoal(state: GameState): Goal {
  if (state.levels.drill < 1) return upgradeGoal(state, 'drill', 'Temper the drill bit')
  if (state.levels.drone < 1) return upgradeGoal(state, 'drone', 'Launch a survey drone')
  if (state.levels.refinery < 1) return upgradeGoal(state, 'refinery', 'Build the refinery')
  const flow = flowPerSec(state)
  if (flow.supply + 1e-9 < flow.demand) return upgradeGoal(state, 'drone', 'Feed the refinery')
  const locked = bodies.find((body) => body.cost > 0 && !state.unlocked.includes(body.id))
  if (locked) {
    return {
      type: 'body',
      id: locked.id,
      label: `Open ${locked.name}`,
      cost: locked.cost,
      have: state.credits,
      currency: 'credits',
    }
  }
  return upgradeGoal(state, 'core', 'Grow the colony core')
}
