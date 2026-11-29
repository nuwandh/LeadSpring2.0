import { useEffect, useRef } from 'react'

// Interactive "mathematical grid" canvas, ported from the Stitch desktop design.
// Only on wide screens with a mouse, never with reduced motion. It draws while the pointer is
// moving (plus a short ease-out), then stops completely; it also pauses in hidden tabs.
const SPACING = 52
const RADIUS = 260
const IDLE_MS = 2500

export default function MathGrid() {
  const ref = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px) and (pointer: fine)')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const canvas = ref.current
    const ctx = canvas && canvas.getContext('2d')
    if (!ctx) return undefined

    let enabled = false
    let raf = 0
    let w = 0
    let h = 0
    let cols = 0
    let rows = 0
    let frame = 0
    let lastMove = 0
    const m = { x: 0, y: 0, tx: 0, ty: 0, active: false }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(w / SPACING) + 1
      rows = Math.ceil(h / SPACING) + 1
      if (!m.active) { m.tx = m.x = w * 0.5; m.ty = m.y = h * 0.4 }
      draw()
    }

    function line(x1, y1, x2, y2, prox) {
      const a = 0.04 + prox * 0.12
      ctx.strokeStyle = prox > 0.4 ? `rgba(201,165,92,${a * 0.75})` : `rgba(123,92,250,${a})`
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
    }

    function draw() {
      ctx.clearRect(0, 0, w, h)
      const wave = frame * 0.018
      ctx.lineWidth = 0.6
      for (let c = 0; c < cols; c++) {
        const gx = c * SPACING
        line(gx, 0, gx, h, Math.max(0, 1 - Math.abs(gx - m.x) / (RADIUS * 1.4)))
      }
      for (let r = 0; r < rows; r++) {
        const gy = r * SPACING
        line(0, gy, w, gy, Math.max(0, 1 - Math.abs(gy - m.y) / (RADIUS * 1.4)))
      }
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const ox = c * SPACING
          const oy = r * SPACING
          const dx = ox - m.x
          const dy = oy - m.y
          const dist = Math.hypot(dx, dy)
          const sway = Math.sin(c * 0.35 + r * 0.35 + wave) * 1.5
          if (dist < RADIUS) {
            const f = 1 - dist / RADIUS
            const ease = f * f * (3 - 2 * f)
            const push = ease * 14
            const ang = Math.atan2(dy, dx)
            const px = ox + Math.cos(ang) * push
            const py = oy + Math.sin(ang) * push + sway
            const cs = 3 + ease * 3.5
            ctx.lineWidth = 1
            ctx.strokeStyle = ease > 0.5 ? `rgba(240,219,165,${0.45 + ease * 0.45})` : `rgba(123,92,250,${0.25 + ease * 0.5})`
            ctx.beginPath()
            ctx.moveTo(px - cs, py); ctx.lineTo(px + cs, py)
            ctx.moveTo(px, py - cs); ctx.lineTo(px, py + cs)
            ctx.stroke()
            if ((c + r) % 6 === 0 && ease > 0.58) {
              ctx.font = '9px "DM Sans", sans-serif'
              ctx.fillStyle = `rgba(201,165,92,${ease * 0.65})`
              ctx.fillText(`${(c * 4).toString(16).padStart(2, '0')}.${(r * 4).toString(16).padStart(2, '0')}`, px + 5, py - 4)
            }
          } else {
            ctx.fillStyle = 'rgba(123,92,250,0.16)'
            ctx.beginPath(); ctx.arc(ox, oy + sway, 0.9, 0, Math.PI * 2); ctx.fill()
          }
        }
      }
      if (m.x > 0 && m.x < w && m.y > 0 && m.y < h) {
        ctx.lineWidth = 0.8
        ctx.strokeStyle = 'rgba(201,165,92,0.22)'
        ctx.beginPath(); ctx.arc(m.x, m.y, 44, 0, Math.PI * 2); ctx.stroke()
        ctx.setLineDash([2, 6])
        ctx.strokeStyle = 'rgba(123,92,250,0.26)'
        ctx.beginPath(); ctx.arc(m.x, m.y, 88, 0, Math.PI * 2); ctx.stroke()
        ctx.setLineDash([])
        ctx.lineWidth = 1
        ctx.strokeStyle = 'rgba(245,154,31,0.55)'
        ctx.beginPath()
        ctx.moveTo(m.x - 5, m.y); ctx.lineTo(m.x + 5, m.y)
        ctx.moveTo(m.x, m.y - 5); ctx.lineTo(m.x, m.y + 5)
        ctx.stroke()
      }
    }

    function tick() {
      raf = 0
      if (!enabled || document.hidden) return
      frame++
      m.x += (m.tx - m.x) * 0.085
      m.y += (m.ty - m.y) * 0.085
      draw()
      const settled = Math.abs(m.tx - m.x) < 0.3 && Math.abs(m.ty - m.y) < 0.3
      if (performance.now() - lastMove > IDLE_MS && settled) return // idle: stop drawing
      raf = requestAnimationFrame(tick)
    }
    const wake = () => { if (enabled && !raf && !document.hidden) raf = requestAnimationFrame(tick) }

    function onMove(e) {
      m.tx = e.clientX; m.ty = e.clientY; m.active = true
      lastMove = performance.now()
      wake()
    }
    const onLeave = () => { m.active = false }
    const onVisibility = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else wake() }
    const onResize = () => { resize(); wake() }

    function sync() {
      const want = mq.matches && !reduced.matches
      if (want === enabled) return
      enabled = want
      canvas.style.display = want ? 'block' : 'none'
      if (want) {
        resize()
        lastMove = performance.now()
        window.addEventListener('pointermove', onMove, { passive: true })
        document.addEventListener('mouseleave', onLeave)
        document.addEventListener('visibilitychange', onVisibility)
        window.addEventListener('resize', onResize)
        wake()
      } else {
        cancelAnimationFrame(raf); raf = 0
        window.removeEventListener('pointermove', onMove)
        document.removeEventListener('mouseleave', onLeave)
        document.removeEventListener('visibilitychange', onVisibility)
        window.removeEventListener('resize', onResize)
      }
    }
    sync()
    mq.addEventListener('change', sync)
    reduced.addEventListener('change', sync)
    return () => {
      enabled = false
      cancelAnimationFrame(raf)
      mq.removeEventListener('change', sync)
      reduced.removeEventListener('change', sync)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ display: 'none', position: 'fixed', inset: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 5, opacity: 0.6 }}
    />
  )
}
