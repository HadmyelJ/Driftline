import { eventCatalog, eventOrder, events, type EventId } from '../config/balance.ts'
import { sorenPower } from './crew.ts'
import { pushLog } from './log.ts'
import type { GameState } from './types.ts'

export interface EventMods {
  tap: number
  drone: number
  credit: number
}

export function eventMods(state: GameState): EventMods {
  if (!state.event) return { tap: 1, drone: 1, credit: 1 }
  const spec = eventCatalog[state.event.id]
  const power = sorenPower(state.crew.soren ?? 0)
  const lift = (mult: number) => 1 + (mult - 1) * power
  return { tap: lift(spec.tap), drone: lift(spec.drone), credit: lift(spec.credit) }
}

export function expireEvent(state: GameState, now: number) {
  if (!state.event || now < state.event.endsAt) return
  const name = eventCatalog[state.event.id].name
  state.event = null
  pushLog(state, `${name} passed.`)
}

/** Starts an event when the cooldown has elapsed. `random` returns 0..1. */
export function maybeRollEvent(state: GameState, now: number, random: () => number = Math.random): boolean {
  expireEvent(state, now)
  if (state.event) return false
  if (state.totalMs < events.firstAfterMs) return false
  if (now < state.nextEventAt) return false
  if (random() > events.chance) {
    state.nextEventAt = now + events.retryMs
    return false
  }
  const index = Math.min(eventOrder.length - 1, Math.floor(random() * eventOrder.length))
  const id: EventId = eventOrder[index] ?? eventOrder[0]
  const spec = eventCatalog[id]
  const duration = spec.durationMs * sorenPower(state.crew.soren ?? 0)
  state.event = { id, endsAt: now + duration }
  state.nextEventAt = state.event.endsAt + events.cooldownMs
  pushLog(state, `${spec.name}. ${spec.blurb}`)
  return true
}
