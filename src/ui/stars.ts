interface Star {
  x: number
  y: number
  z: number
  a: number
  layer: number
}

interface Streak {
  x: number
  y: number
  life: number
}

export function startStars(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let stars: Star[] = []
  let streaks: Streak[] = []
  let width = window.innerWidth
  let height = window.innerHeight

  const resize = () => {
    width = window.innerWidth
    height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const area = width * height
    const count = Math.max(48, Math.min(110, Math.round(area / 16000)))
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: 0.35 + Math.random() * 1.6,
      a: 0.2 + Math.random() * 0.75,
      layer: Math.random() < 0.55 ? 0 : Math.random() < 0.7 ? 1 : 2,
    }))
  }

  const draw = (move: boolean) => {
    ctx.clearRect(0, 0, width, height)
    const drift = [0.04, 0.1, 0.2]
    for (const star of stars) {
      if (move) {
        star.y += (drift[star.layer] ?? 0.1) * star.z
        star.x += (star.layer - 1) * 0.03
        if (star.y > height) {
          star.y = 0
          star.x = Math.random() * width
        }
        if (star.x < 0) star.x = width
        if (star.x > width) star.x = 0
      }
      ctx.globalAlpha = star.a * (0.45 + star.layer * 0.25)
      ctx.fillStyle = star.layer === 2 ? '#f2d2a4' : star.layer === 1 ? '#d5e6ff' : '#8ea0c0'
      const radius = star.layer === 2 ? 1.6 : star.layer === 1 ? 1.15 : 0.7
      ctx.fillRect(star.x, star.y, radius, radius)
    }
    if (move && streaks.length < 2 && Math.random() < 0.004) {
      streaks.push({ x: Math.random() * width, y: Math.random() * height * 0.6, life: 1 })
    }
    for (const streak of streaks) {
      streak.life -= 0.02
      streak.x += 6
      streak.y += 3.2
      ctx.globalAlpha = Math.max(0, streak.life)
      ctx.strokeStyle = '#f7e2c4'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(streak.x, streak.y)
      ctx.lineTo(streak.x - 16, streak.y - 8)
      ctx.stroke()
    }
    streaks = streaks.filter((streak) => streak.life > 0)
    ctx.globalAlpha = 1
  }

  const frame = () => {
    if (!document.hidden) draw(!reduced)
    window.requestAnimationFrame(frame)
  }

  resize()
  window.addEventListener('resize', resize)
  window.requestAnimationFrame(frame)
}
