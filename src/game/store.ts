/**
 * The live claim.
 *
 * boot() reads localStorage, then catchUp() pays any time the tab was closed.
 * tick() runs about ten times a second while the tab is visible.
 * Buys, unlocks, and reset save immediately.
 * Taps do not. flush() runs every few seconds and when the tab hides.
 */
import { timing, type CrewId } from '../config/balance.ts'
import { noteEventSeen, syncAchievements } from './achievements.ts'
import { hireCrew } from './crew.ts'
import { claimLogin, refreshLogin } from './daily.ts'
import { parseClock } from './format.ts'
import { mine as mineOre, park as parkRig, tryBuy, tryUnlock } from './economy.ts'
import { maybeRollEvent } from './events.ts'
import { catchUp } from './offline.ts'
import { rebirth } from './prestige.ts'
import { load, persist } from './save.ts'
import { createInitial } from './state.ts'
import type { BodyId, GameState, Settings, UpgradeId } from './types.ts'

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
  const params = new URLSearchParams(location.search)
  const raw = params.get('offline')
  if (raw) {
    const ms = parseClock(raw)
    if (ms !== null && ms > 0) {
      current.lastTick = Date.now() - ms
      current.pending = null
    }
  }
  const eventName = params.get('event')
  if (eventName === 'meteor' || eventName === 'vein' || eventName === 'flare') {
    current.event = { id: eventName, endsAt: Date.now() + 60_000 }
    current.totalMs = Math.max(current.totalMs, 80_000)
  }
}

function afterChange() {
  syncAchievements(state)
}

export function boot() {
  const now = Date.now()
  const loaded = load(now)
  state = loaded.state
  discarded = loaded.discarded
  skewForDev(state)
  catchUp(state, Date.now())
  refreshLogin(state, Date.now())
  afterChange()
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
  afterChange()
  emit('tick')
  return gain
}

export function buy(id: UpgradeId): boolean {
  const ok = tryBuy(state, id)
  if (!ok) return false
  afterChange()
  persist(state)
  emit('event')
  return true
}

export function unlock(id: BodyId): boolean {
  const ok = tryUnlock(state, id)
  if (!ok) return false
  afterChange()
  persist(state)
  emit('event')
  return true
}

export function hire(id: CrewId): boolean {
  const ok = hireCrew(state, id)
  if (!ok) return false
  afterChange()
  persist(state)
  emit('event')
  return true
}

export function claimDaily(): boolean {
  const ok = claimLogin(state, Date.now())
  if (!ok) return false
  afterChange()
  persist(state)
  emit('event')
  return true
}

export function prestige(): boolean {
  const ok = rebirth(state, Date.now())
  if (!ok) return false
  afterChange()
  persist(state)
  emit('event')
  return true
}

export function patchSettings(partial: Partial<Settings>) {
  state.settings = { ...state.settings, ...partial }
  if (typeof partial.sfx === 'number') state.settings.sfx = Math.max(0, Math.min(1, partial.sfx))
  if (typeof partial.music === 'number') state.settings.music = Math.max(0, Math.min(1, partial.music))
  persist(state)
  emit('event')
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
  const settings = state.settings
  state = createInitial(Date.now())
  state.settings = settings
  discarded = false
  persist(state)
  emit('event')
}

export function tick(now = Date.now()) {
  const away = now - state.lastTick
  if (away < timing.tickMs / 2) return
  const pendingBefore = state.pending
  const eventBefore = state.event?.id ?? null
  catchUp(state, now)
  let rolled = false
  if (away < timing.welcomeAfterSeconds * 1000) rolled = maybeRollEvent(state, now)
  if (rolled) noteEventSeen(state)
  afterChange()
  const returned =
    away >= timing.welcomeAfterSeconds * 1000 ||
    state.pending !== pendingBefore ||
    rolled ||
    (state.event?.id ?? null) !== eventBefore
  if (returned) persist(state)
  emit(returned ? 'event' : 'tick')
}

export function flush() {
  persist(state)
}
