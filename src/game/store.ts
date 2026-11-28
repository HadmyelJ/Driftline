/**
 * The live claim.
 *
 * boot() reads localStorage, then catchUp() pays any time the tab was closed.
 * tick() runs about ten times a second while the tab is visible.
 * Buys, unlocks, and reset save immediately.
 * Taps do not. flush() runs every few seconds and when the tab hides.
 */
import { timing } from '../config/balance.ts'
import { parseClock } from './format.ts'
import {
  mine as mineOre,
  park as parkRig,
  tryBuy,
  tryUnlock,
} from './economy.ts'
import { catchUp } from './offline.ts'
import { load, persist } from './save.ts'
import { createInitial } from './state.ts'
import type { BodyId, GameState, UpgradeId } from './types.ts'

type Kind = 'tick' | 'event'
type Listener = (kind: Kind) => void

const listeners = new Set<Listener>()
let state: GameState = createInitial(0)
let discarded = false

function emit(kind: Kind) {
  for (const listener of listeners) listener(kind)
}

function skewForDev(current: GameState) {
  if (!import.meta.env.DEV) return
  if (typeof location === 'undefined') return
  const raw = new URLSearchParams(location.search).get('offline')
  if (!raw) return
  const ms = parseClock(raw)
  if (ms === null || ms <= 0) return
  current.lastTick = Date.now() - ms
  current.pending = null
}

export function boot() {
  const loaded = load(Date.now())
  state = loaded.state
  discarded = loaded.discarded
  skewForDev(state)
  catchUp(state, Date.now())
  persist(state)
}

export function getState(): GameState {
  return state
}

export function wasDiscarded(): boolean {
  return discarded
}

export function clearDiscarded() {
  discarded = false
}

export function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function mine(): number {
  const gain = mineOre(state)
  emit('tick')
  return gain
}

export function buy(id: UpgradeId): boolean {
  const ok = tryBuy(state, id)
  if (!ok) return false
  persist(state)
  emit('event')
  return true
}

export function unlock(id: BodyId): boolean {
  const ok = tryUnlock(state, id)
  if (!ok) return false
  persist(state)
  emit('event')
  return true
}

export function park(id: BodyId): boolean {
  const ok = parkRig(state, id)
  if (!ok) return false
  persist(state)
  emit('event')
  return true
}

export function dismissPending() {
  state.pending = null
  persist(state)
  emit('event')
}

export function resetClaim() {
  state = createInitial(Date.now())
  discarded = false
  persist(state)
  emit('event')
}

export function tick(now = Date.now()) {
  const away = now - state.lastTick
  if (away < timing.tickMs / 2) return
  const pendingBefore = state.pending
  catchUp(state, now)
  const returned = away >= timing.welcomeAfterSeconds * 1000 || state.pending !== pendingBefore
  if (returned) persist(state)
  emit(returned ? 'event' : 'tick')
}

export function flush() {
  persist(state)
}
