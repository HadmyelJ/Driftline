import { describe, expect, it } from 'vitest'
import { formatDuration, formatNumber, formatRate, parseClock } from '../src/game/format.ts'

describe('formatNumber', () => {
  it('keeps small amounts readable', () => {
    expect(formatNumber(0)).toBe('0')
    expect(formatNumber(1)).toBe('1')
    expect(formatNumber(1.5)).toBe('1.5')
    expect(formatNumber(12)).toBe('12')
    expect(formatNumber(12.26)).toBe('12.3')
    expect(formatNumber(999.9)).toBe('999')
  })

  it('uses suffixes and rolls 1000 of a tier into the next one', () => {
    expect(formatNumber(1000)).toBe('1K')
    expect(formatNumber(1500)).toBe('1.5K')
    expect(formatNumber(999_999)).toBe('1M')
    expect(formatNumber(1_500_000)).toBe('1.5M')
    expect(formatNumber(1_000_000_000)).toBe('1B')
    expect(formatNumber(1e12)).toBe('1T')
    expect(formatNumber(1e15)).toBe('1Qa')
  })

  it('keeps a sign on negative rates', () => {
    expect(formatNumber(-2.5)).toBe('-2.5')
    expect(formatRate(-1.25)).toBe('-1.25/s')
    expect(formatRate(0)).toBe('0/s')
    expect(formatRate(0.25)).toBe('0.25/s')
  })
})

describe('time', () => {
  it('formats durations and parses the dev clock', () => {
    expect(formatDuration(45_000)).toBe('45s')
    expect(formatDuration(125_000)).toBe('2m 5s')
    expect(formatDuration(3 * 3_600_000 + 14 * 60_000)).toBe('3h 14m')
    expect(parseClock('2h')).toBe(7_200_000)
    expect(parseClock('45m')).toBe(2_700_000)
    expect(parseClock('30s')).toBe(30_000)
    expect(parseClock('later')).toBeNull()
  })
})
