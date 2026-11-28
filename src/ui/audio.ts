const KEY = 'driftline-sound'

let ctx: AudioContext | null = null
let enabled = false

function readEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

enabled = readEnabled()

export function soundEnabled(): boolean {
  return enabled
}

function context(): AudioContext | null {
  const AudioCtx = window.AudioContext
  if (!AudioCtx) return null
  if (!ctx) ctx = new AudioCtx()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function setSound(on: boolean) {
  enabled = on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // The preference stays for this tab only.
  }
  if (on) context()
}

function tone(frequency: number, duration: number, type: OscillatorType, gain: number) {
  if (!enabled) return
  const audio = context()
  if (!audio) return
  const oscillator = audio.createOscillator()
  const amp = audio.createGain()
  oscillator.type = type
  oscillator.frequency.value = frequency
  amp.gain.setValueAtTime(gain, audio.currentTime)
  amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration)
  oscillator.connect(amp)
  amp.connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime + duration + 0.02)
}

export function playTap() {
  tone(150 + Math.random() * 30, 0.05, 'triangle', 0.03)
}

export function playBuy() {
  tone(420, 0.07, 'sine', 0.04)
}

export function playUnlock() {
  tone(520, 0.08, 'sine', 0.04)
  window.setTimeout(() => tone(680, 0.1, 'sine', 0.04), 80)
}
