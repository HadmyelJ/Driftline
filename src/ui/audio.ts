/**
 * All sound is synthesized here. Nothing is fetched.
 * A low pad plus a slow pentatonic line is the claim's background music.
 * Effects are short tones, scaled by the saved sfx volume.
 */
import { getState } from '../game/store.ts'

let ctx: AudioContext | null = null
let musicBus: GainNode | null = null
let started = false
let step = 0

const melody = [220, 247, 262, 294, 330, 294, 262, 196, 247, 220]

function volumes(): { sfx: number; music: number } {
  try {
    const settings = getState().settings
    if (settings.muted) return { sfx: 0, music: 0 }
    return { sfx: settings.sfx, music: settings.music }
  } catch {
    return { sfx: 0, music: 0 }
  }
}

function context(): AudioContext | null {
  const AudioCtx = window.AudioContext
  if (!AudioCtx) return null
  if (!ctx) ctx = new AudioCtx()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function ensureMusic(audio: AudioContext) {
  if (started) return
  started = true
  musicBus = audio.createGain()
  musicBus.gain.value = 0
  musicBus.connect(audio.destination)

  const pad = audio.createOscillator()
  pad.type = 'sine'
  pad.frequency.value = 55
  const padLevel = audio.createGain()
  padLevel.gain.value = 0.22
  pad.connect(padLevel)
  padLevel.connect(musicBus)
  pad.start()

  const shimmer = audio.createOscillator()
  shimmer.type = 'triangle'
  shimmer.frequency.value = 110
  const shimmerLevel = audio.createGain()
  shimmerLevel.gain.value = 0.04
  shimmer.connect(shimmerLevel)
  shimmerLevel.connect(musicBus)
  shimmer.start()

  window.setInterval(() => {
    if (!musicBus || volumes().music <= 0) return
    const note = audio.createOscillator()
    const level = audio.createGain()
    note.type = 'sine'
    note.frequency.value = melody[step % melody.length] ?? 220
    step += 1
    const now = audio.currentTime
    level.gain.setValueAtTime(0.0001, now)
    level.gain.exponentialRampToValueAtTime(0.07, now + 0.06)
    level.gain.exponentialRampToValueAtTime(0.0001, now + 1.35)
    note.connect(level)
    level.connect(musicBus)
    note.start()
    note.stop(now + 1.45)
  }, 1700)
}

export function syncAudio() {
  if (!musicBus) return
  musicBus.gain.value = volumes().music * 0.22
}

/** Call from a tap or a settings change so the browser allows sound. */
export function resumeAudio() {
  const audio = context()
  if (!audio) return
  ensureMusic(audio)
  syncAudio()
}

function tone(frequency: number, duration: number, type: OscillatorType, gain: number) {
  const level = volumes().sfx
  if (level <= 0) return
  const audio = context()
  if (!audio) return
  const oscillator = audio.createOscillator()
  const amp = audio.createGain()
  oscillator.type = type
  oscillator.frequency.value = frequency
  const now = audio.currentTime
  amp.gain.setValueAtTime(gain * level, now)
  amp.gain.exponentialRampToValueAtTime(0.001, now + duration)
  oscillator.connect(amp)
  amp.connect(audio.destination)
  oscillator.start()
  oscillator.stop(now + duration + 0.02)
}

export function playTap() {
  tone(148 + Math.random() * 36, 0.05, 'triangle', 0.045)
}

export function playBuy() {
  tone(420, 0.07, 'sine', 0.05)
}

export function playUnlock() {
  tone(520, 0.08, 'sine', 0.05)
  window.setTimeout(() => tone(680, 0.12, 'sine', 0.045), 90)
}

export function playPrestige() {
  tone(196, 0.16, 'triangle', 0.05)
  window.setTimeout(() => tone(392, 0.22, 'sine', 0.04), 120)
}

export function playEvent() {
  tone(660, 0.09, 'square', 0.02)
  window.setTimeout(() => tone(880, 0.12, 'sine', 0.04), 80)
}
