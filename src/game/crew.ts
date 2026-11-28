import { crew, crewOrder, type CrewId } from '../config/balance.ts'
import { pushLog } from './log.ts'
import type { GameState } from './types.ts'

export function crewCost(id: CrewId, level: number): number {
  const spec = crew[id]
  const cost = spec.baseCost * Math.pow(spec.costGrowth, level)
  return Number.isFinite(cost) ? cost : Number.POSITIVE_INFINITY
}

export function hireCrew(state: GameState, id: CrewId): boolean {
  if (!crewOrder.includes(id)) return false
  const level = state.crew[id] ?? 0
  const cost = crewCost(id, level)
  if (!(state.credits + 1e-6 >= cost)) return false
  state.credits = Math.max(0, state.credits - cost)
  state.crew[id] = level + 1
  const spec = crew[id]
  pushLog(state, level === 0 ? `${spec.name} signed on.` : `${spec.name} raised to rank ${level + 1}.`)
  return true
}

export function miraMult(level: number): number {
  return 1 + level * crew.mira.perLevel
}

export function junMult(level: number): number {
  return 1 + level * crew.jun.perLevel
}

/** Added to credits-per-ore, before rock quality and embers. */
export function imaniBonus(level: number): number {
  return level * crew.imani.perLevel
}

/** Scales how far an event's bonus sits above ×1, and stretches its duration. */
export function sorenPower(level: number): number {
  return 1 + level * crew.soren.perLevel
}
