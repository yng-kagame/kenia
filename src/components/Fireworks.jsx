import { useEffect, useRef } from 'react'
import { fitCanvas, useCalmMotion, useInView, useStaticMotion } from '../lib/hooks.js'
import { getQuality, subscribe } from '../lib/scheduler.js'

// Silent fireworks on a plain 2D canvas: no audio, no libraries, no network.
// Soft gold, warm white, blush and champagne. Resizes with its parent, honours
// devicePixelRatio, pauses off screen / in a hidden tab, and tidies up fully.

const PALETTES = [
  ['#f0c987', '#fff1cf'], // soft gold
  ['#fff6e6', '#f5dcc0'], // warm white
  ['#f5b9c6', '#ffe3e8'], // blush pink
  ['#ecd9b8', '#fffaf0'], // champagne
  ['#f0c987', '#f5b9c6'], // gold + blush
]

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const PAL_RGB = PALETTES.map((p) => p.map(hexToRgb))

export default function Fireworks() {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const reduced = useStaticMotion()
  const calm = useCalmMotion()
  const calmRef = useRef(calm)
  calmRef.current = calm
  const inView = useInView(wrapRef, '0px')
  const control = useRef({})

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let W = 0
    let H = 0
    let dpr = 1
    let maxParticles = 420
    let rockets = []
    let sparks = []
    let nextLaunch = 0.3
    let T = 0
    let unsub = null
    let running = false
    const timers = new Set()

    const rand = (a, b) => a + Math.random() * (b - a)
    const pick = (arr) => arr[(Math.random() * arr.length) | 0]

    const unit = () => Math.min(1.3, Math.max(0.82, Math.min(W, H * 1.3) / 800))

    function launch(xFrac) {
      const u = unit()
      const x = (xFrac ?? rand(0.14, 0.86)) * W
      const targetY = rand(0.16, 0.5) * H
      rockets.push({
        x,
        y: H + 10,
        sx: x,
        ty: targetY,
        t: 0,
        dur: rand(0.95, 1.5),
        drift: rand(-26, 26) * u,
        pal: (Math.random() * PAL_RGB.length) | 0,
        trail: [],
      })
    }

    function burst(x, y, palIdx) {
      const u = unit()
      const [main, alt] = PAL_RGB[palIdx]
      const roll = Math.random()
      const lowPower = maxParticles < 400
      const kind = roll < 0.4 ? 'peony' : roll < 0.62 ? 'ring' : roll < 0.84 ? 'willow' : 'double'
      const add = (n, speed, o) => {
        for (let i = 0; i < n; i++) {
          const a = o.ring ? (i / n) * Math.PI * 2 : Math.random() * Math.PI * 2
          const s = o.ring ? speed : speed * (0.35 + Math.sqrt(Math.random()) * 0.65)
          sparks.push({
            x,
            y,
            px: x,
            py: y,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            life: 0,
            max: o.life * rand(0.8, 1.15),
            drag: o.drag,
            g: o.g,
            size: o.size * rand(0.8, 1.2) * u,
            rgb: Math.random() < o.altChance ? alt : main,
            tw: Math.random() < 0.35,
            twp: rand(0, 6.28),
            tail: o.tail,
          })
        }
      }
      const k = (lowPower ? 0.65 : 1) * (calmRef.current ? 0.75 : 1) * Math.max(0.55, getQuality())
      if (kind === 'peony') add(Math.round(130 * k), 260 * u, { life: 2.0, drag: 1.5, g: 80 * u, size: 1.55, altChance: 0.3, tail: 0.12 })
      if (kind === 'ring') add(Math.round(84 * k), 225 * u, { ring: true, life: 1.9, drag: 1.45, g: 60 * u, size: 1.6, altChance: 0.2, tail: 0.12 })
      if (kind === 'willow') add(Math.round(100 * k), 185 * u, { life: 3.1, drag: 1.0, g: 125 * u, size: 1.4, altChance: 0.12, tail: 0.2 })
      if (kind === 'double') {
        add(Math.round(96 * k), 260 * u, { life: 2.0, drag: 1.5, g: 80 * u, size: 1.55, altChance: 0.15, tail: 0.12 })
        add(Math.round(48 * k), 125 * u, { ring: true, life: 1.7, drag: 1.4, g: 60 * u, size: 1.5, altChance: 1, tail: 0.1 })
      }
      // a soft flash of light at the heart of the burst
      sparks.push({ flash: true, x, y, life: 0, max: 0.35, rgb: alt, size: 70 * u })
    }

    const clear = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }

    function update(dt) {
      T += dt
      nextLaunch -= dt
      if (nextLaunch <= 0 && sparks.length < maxParticles * getQuality()) {
        launch()
        if (Math.random() < 0.28) {
          const id = setTimeout(() => {
            timers.delete(id)
            if (running) launch()
          }, rand(150, 380))
          timers.add(id)
        }
        nextLaunch = rand(0.75, 1.9) * (calmRef.current ? 1.35 : 1) / Math.max(0.6, getQuality())
      }
      for (const r of rockets) {
        r.t += dt / r.dur
        const e = 1 - Math.pow(1 - Math.min(1, r.t), 2.2)
        r.px = r.x
        r.py = r.y
        r.x = r.sx + r.drift * e
        r.y = H + 10 + (r.ty - (H + 10)) * e
        r.trail.push([r.x, r.y])
        if (r.trail.length > 7) r.trail.shift()
        if (r.t >= 1) {
          r.done = true
          burst(r.x, r.y, r.pal)
        }
      }
      rockets = rockets.filter((r) => !r.done)
      const damp = (d) => Math.exp(-d * dt)
      for (const s of sparks) {
        s.life += dt
        if (s.flash) continue
        s.px = s.x
        s.py = s.y
        const d = damp(s.drag)
        s.vx *= d
        s.vy = s.vy * d + s.g * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
      }
      sparks = sparks.filter((s) => s.life < s.max)
    }

    function render() {
      clear()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      // rockets
      for (const r of rockets) {
        const [c] = PAL_RGB[r.pal]
        for (let i = 0; i < r.trail.length; i++) {
          const a = (i / r.trail.length) * 0.6
          ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`
          ctx.beginPath()
          ctx.arc(r.trail[i][0], r.trail[i][1], 1.1 + (i / r.trail.length) * 0.9, 0, 6.283)
          ctx.fill()
        }
      }
      for (const s of sparks) {
        const p = s.life / s.max
        if (s.flash) {
          const a = (1 - p) * 0.3
          const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size * (0.4 + p))
          g.addColorStop(0, `rgba(${s.rgb[0]},${s.rgb[1]},${s.rgb[2]},${a})`)
          g.addColorStop(1, `rgba(${s.rgb[0]},${s.rgb[1]},${s.rgb[2]},0)`)
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.size * (0.4 + p), 0, 6.283)
          ctx.fill()
          continue
        }
        let a = Math.pow(1 - p, 1.4)
        if (s.tw) a *= 0.55 + 0.45 * Math.sin(s.twp + s.life * 22)
        if (a <= 0.01) continue
        const [r, g, b] = s.rgb
        // streak: from where it was a few frames ago to where it is now
        const tx = s.x - s.vx * s.tail
        const ty = s.y - s.vy * s.tail
        ctx.strokeStyle = `rgba(${r},${g},${b},${Math.min(1, a * 0.95)})`
        ctx.lineWidth = s.size
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(s.x, s.y)
        ctx.stroke()
        // soft glow on the head
        ctx.fillStyle = `rgba(${r},${g},${b},${a * 0.3})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size * 3.2, 0, 6.283)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    function tick(dt) {
      if (!running) return
      update(dt)
      render()
    }

    function drawStaticFrame() {
      // reduced motion: a still, quiet composition of three bursts
      rockets = []
      sparks = []
      const saved = Math.random
      let seed = 11
      Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
      burst(W * 0.28, H * 0.3, 0)
      burst(W * 0.72, H * 0.24, 2)
      burst(W * 0.5, H * 0.42, 3)
      Math.random = saved
      nextLaunch = 999
      for (let i = 0; i < 14; i++) update(0.05)
      render()
      sparks = []
    }

    const stopFit = fitCanvas(canvas, (w, h, d) => {
      W = w
      H = h
      dpr = d
      maxParticles = w < 640 ? 340 : 640
      if (!running) {
        clear()
        if (control.current.reduced) drawStaticFrame()
      }
    })

    control.current.start = () => {
      if (running) return
      running = true
      unsub = subscribe(tick)
    }
    control.current.stop = () => {
      running = false
      if (unsub) {
        unsub()
        unsub = null
      }
      timers.forEach(clearTimeout)
      timers.clear()
    }
    control.current.still = () => {
      clear()
      drawStaticFrame()
    }

    return () => {
      running = false
      if (unsub) unsub()
      unsub = null
      timers.forEach(clearTimeout)
      timers.clear()
      stopFit()
      control.current = {}
    }
  }, [])

  useEffect(() => {
    const c = control.current
    c.reduced = reduced
    if (reduced) {
      c.stop && c.stop()
      c.still && c.still()
    } else if (inView) {
      c.start && c.start()
    } else {
      c.stop && c.stop()
    }
  }, [reduced, inView])

  return (
    <div ref={wrapRef} className="fireworks" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
