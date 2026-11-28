export function seedFrom(id: string): number {
  let hash = 2166136261
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0
}

function mulberry32(seed: number) {
  let value = seed >>> 0
  return () => {
    value = (value + 0x6d2b79f5) | 0
    let t = Math.imul(value ^ (value >>> 15), 1 | value)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hsl(hue: number, sat: number, light: number, alpha = 1): string {
  const base = `hsl(${hue} ${sat}% ${light}%)`
  if (alpha >= 1) return base
  return `hsl(${hue} ${sat}% ${light}% / ${alpha})`
}

let sequence = 0

/** A rocky blob. `fancy` adds the ground glow and beacon used on the main stage. */
export function asteroidMarkup(id: string, hue: number, fancy: boolean): string {
  const rand = mulberry32(seedFrom(id) + hue)
  const count = 12
  const points: { x: number; y: number }[] = []
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2
    const radius = 58 + rand() * 18
    points.push({
      x: 100 + Math.cos(angle) * radius,
      y: 102 + Math.sin(angle) * radius * 0.94,
    })
  }
  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < count; i += 1) {
    const p0 = points[(i - 1 + count) % count]
    const p1 = points[i]
    const p2 = points[(i + 1) % count]
    const p3 = points[(i + 2) % count]
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  path += ' Z'

  const craters: string[] = []
  for (let i = 0; i < 6; i += 1) {
    const angle = rand() * Math.PI * 2
    const dist = 8 + rand() * 26
    const rx = 4 + rand() * 8
    const ry = rx * (0.65 + rand() * 0.35)
    const cx = 100 + Math.cos(angle) * dist
    const cy = 104 + Math.sin(angle) * dist
    craters.push(
      `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${hsl(hue, 28, 18, 0.45)}" transform="rotate(${(rand() * 40 - 20).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`,
    )
  }

  const uid = `${id}-${sequence++}`
  const glow = fancy
    ? `<ellipse cx="100" cy="158" rx="58" ry="14" fill="${hsl(hue, 80, 60, 0.22)}"/>`
    : ''
  const beacon = fancy ? `<circle class="beacon" cx="132" cy="72" r="2.5" fill="${hsl(160, 70, 78)}"/>` : ''

  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="${uid}" cx="32%" cy="28%" r="78%">
        <stop offset="0%" stop-color="${hsl(hue, 62, 78)}"/>
        <stop offset="46%" stop-color="${hsl(hue, 42, 48)}"/>
        <stop offset="100%" stop-color="${hsl(hue, 32, 22)}"/>
      </radialGradient>
    </defs>
    ${glow}
    <ellipse cx="100" cy="108" rx="74" ry="18" fill="${hsl(hue, 40, 8, 0.35)}"/>
    <path d="${path}" fill="url(#${uid})"/>
    <path d="${path}" fill="none" stroke="${hsl(hue, 30, 12, 0.45)}" stroke-width="2"/>
    ${craters.join('')}
    <path d="M78 92 C90 110 112 96 128 118" fill="none" stroke="${hsl(hue, 20, 16, 0.35)}" stroke-width="1.4"/>
    <ellipse cx="78" cy="78" rx="22" ry="11" fill="#fff" opacity="0.2" transform="rotate(-28 78 78)"/>
    <ellipse cx="118" cy="120" rx="10" ry="6" fill="${hsl(hue, 80, 70, 0.18)}"/>
    ${beacon}
  </svg>`
}
