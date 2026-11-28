export function startStars(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let stars: { x: number; y: number; z: number; a: number }[] = []

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.floor(window.innerWidth * dpr)
    canvas.height = Math.floor(window.innerHeight * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = Math.max(40, Math.min(120, Math.round((window.innerWidth * window.innerHeight) / 14000)))
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      z: 0.4 + Math.random() * 1.5,
      a: 0.25 + Math.random() * 0.7,
    }))
  }

  const draw = (move: boolean) => {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    for (const star of stars) {
      if (move) {
        star.y += star.z * 0.12
        if (star.y > window.innerHeight) {
          star.y = 0
          star.x = Math.random() * window.innerWidth
        }
      }
      ctx.globalAlpha = star.a
      ctx.fillStyle = star.z > 1.35 ? '#f0d2a8' : '#d7e6ff'
      const radius = star.z > 1.25 ? 1.5 : 0.9
      ctx.fillRect(star.x, star.y, radius, radius)
    }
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
