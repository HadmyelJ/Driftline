const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc']

function trim(value: string): string {
  return value.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')
}

/** Compact numbers: 12, 1.5K, 2.4M, 1B, then Qa, Qi, and on. */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  const n = Math.abs(value)
  if (n < 1000) {
    if (n === 0) return '0'
    if (n < 10) return sign + trim(n.toFixed(2))
    if (n < 100) return sign + trim(n.toFixed(1))
    return sign + String(Math.floor(n))
  }

  let scaled = n
  let tier = 0
  while (scaled >= 1000 && tier < SUFFIXES.length - 1) {
    scaled /= 1000
    tier += 1
  }
  const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2
  let text = trim(scaled.toFixed(digits))
  if (Number(text) >= 1000 && tier < SUFFIXES.length - 1) {
    text = '1'
    tier += 1
  }
  return sign + text + SUFFIXES[tier]
}

export function formatRate(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 0.005) return '0/s'
  return `${formatNumber(value)}/s`
}

export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${secs}s`
  return `${secs}s`
}

/** "45m", "2h", "30s" — used by the dev-only ?offline= hook. */
export function parseClock(raw: string): number | null {
  const match = /^(\d+(?:\.\d+)?)(s|m|h)$/i.exec(raw.trim())
  if (!match) return null
  const amount = Number(match[1])
  if (!Number.isFinite(amount) || amount < 0) return null
  const unit = match[2].toLowerCase()
  const mul = unit === 'h' ? 3_600_000 : unit === 'm' ? 60_000 : 1_000
  return amount * mul
}
