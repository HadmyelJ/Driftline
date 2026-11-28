/**
 * localStorage is the save file. It is a JSON document with version 1.
 * Adding a new upgrade is safe: missing levels load as 0.
 * A newer version number, or garbage, starts a fresh claim instead of guessing.
 */
import {
  bodies,
  SAVE_KEY,
  SAVE_VERSION,
  logLimit,
  upgradeOrder,
  type BodyId,
  type UpgradeId,
} from '../config/balance.ts'
import { createInitial, emptyLevels } from './state.ts'
import type { GameState, OfflinePending } from './types.ts'

export function encode(state: GameState): string {
  return JSON.stringify(state)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function num(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null
  return value
}

function isBodyId(value: string): value is BodyId {
  return bodies.some((body) => body.id === value)
}

function parsePending(value: unknown): OfflinePending | null {
  if (!isRecord(value)) return null
  const awayMs = num(value.awayMs)
  const countedMs = num(value.countedMs)
  const produced = num(value.produced)
  const cracked = num(value.cracked)
  const credits = num(value.credits)
  if (
    awayMs === null ||
    countedMs === null ||
    produced === null ||
    cracked === null ||
    credits === null
  ) {
    return null
  }
  return {
    awayMs,
    countedMs,
    produced,
    cracked,
    credits,
    capped: value.capped === true,
  }
}

export function decode(raw: string | null, now: number): GameState | null {
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(data) || data.version !== SAVE_VERSION) return null
  const ore = num(data.ore)
  const credits = num(data.credits)
  if (ore === null || credits === null) return null

  const levels = emptyLevels()
  if (isRecord(data.levels)) {
    for (const id of upgradeOrder) {
      const level = num(data.levels[id])
      if (level !== null) levels[id as UpgradeId] = Math.min(10_000, Math.floor(level))
    }
  }

  const unlocked: BodyId[] = [bodies[0].id]
  if (Array.isArray(data.unlocked)) {
    for (const entry of data.unlocked) {
      if (typeof entry === 'string' && isBodyId(entry) && !unlocked.includes(entry)) {
        unlocked.push(entry)
      }
    }
  }

  let active: BodyId = bodies[0].id
  if (typeof data.activeBody === 'string' && isBodyId(data.activeBody) && unlocked.includes(data.activeBody)) {
    active = data.activeBody
  }

  let lastTick = num(data.lastTick)
  if (lastTick === null || lastTick < 1_000_000_000_000 || lastTick > now + 86_400_000) {
    lastTick = now
  }
  const createdAt = num(data.createdAt) ?? now
  const log = Array.isArray(data.log)
    ? data.log.filter((line): line is string => typeof line === 'string').slice(0, logLimit)
    : []

  return {
    version: SAVE_VERSION,
    ore,
    credits,
    totalOre: num(data.totalOre) ?? ore,
    totalCredits: num(data.totalCredits) ?? credits,
    oreCracked: num(data.oreCracked) ?? 0,
    taps: Math.floor(num(data.taps) ?? 0),
    totalMs: num(data.totalMs) ?? 0,
    createdAt,
    lastTick,
    activeBody: active,
    unlocked,
    levels,
    pending: parsePending(data.pending),
    log,
  }
}

export function load(now: number): { state: GameState; discarded: boolean } {
  let raw: string | null
  try {
    raw = localStorage.getItem(SAVE_KEY)
  } catch {
    return { state: createInitial(now), discarded: false }
  }
  if (raw === null) return { state: createInitial(now), discarded: false }
  const state = decode(raw, now)
  if (!state) return { state: createInitial(now), discarded: true }
  return { state, discarded: false }
}

export function persist(state: GameState) {
  try {
    localStorage.setItem(SAVE_KEY, encode(state))
  } catch {
    // Private mode or a full disk. The claim lives until this tab closes.
  }
}
