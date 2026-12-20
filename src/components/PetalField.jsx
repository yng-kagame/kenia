import { useEffect, useRef } from 'react'
import { fitCanvas, useCalmMotion, useInView, useStaticMotion } from '../lib/hooks.js'
import { getQuality, subscribe } from '../lib/scheduler.js'

// Cherry petals drifting on a wind field. Plain Canvas 2D, no dependencies.
//  - petals are born around the blossom clusters (`getSpawn` maps tree tips to screen px)
//  - wind = slow base breeze + rolling gusts; each petal has its own drag, so they separate
//  - each petal flutters sideways (curved path), spins, and "flips" (squashes in 3D)
//  - pre-rendered sprites keep every frame cheap

const PINKS = [
  ['#fff1f3', '#f6c3cf'],
  ['#fde3e8', '#f2a9bb'],
  ['#ffeaee', '#efb3c3'],
  ['#fbd6de', '#e898ae'],
]
const SIZES = [8, 11, 15, 20]

function makeSprite(size, [c1, c2], dpr) {
  const w = Math.ceil(size * 1.25 * dpr)
  const h = Math.ceil(size * 1.25 * dpr)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.translate(w / 2, h / 2)
  const s = size * dpr
  // petal outline: rounded teardrop with the little notch cherry petals have at the tip
  g.beginPath()
  g.moveTo(0, s * 0.52)
  g.bezierCurveTo(s * 0.62, s * 0.3, s * 0.56, -s * 0.38, s * 0.14, -s * 0.5)
  g.quadraticCurveTo(0, -s * 0.36, -s * 0.14, -s * 0.5)
  g.bezierCurveTo(-s * 0.56, -s * 0.38, -s * 0.62, s * 0.3, 0, s * 0.52)
  g.closePath()
  const grad = g.createLinearGradient(0, s * 0.5, 0, -s * 0.5)
  grad.addColorStop(0, c2)
  grad.addColorStop(0.7, c1)
  grad.addColorStop(1, c1)
  g.fillStyle = grad
  g.fill()
  return c
}

export default function PetalField({ getView, spawnPoints }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const reduced = useStaticMotion()
  const calm = useCalmMotion()
  const inView = useInView(wrapRef, '100px')
  const active = inView && !reduced

  const stateRef = useRef({ running: false })

  // Static frame for reduced motion (and so something exists before the first tick)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    let sprites = []
    let dpr = 1
    let W = 0
    let H = 0

    // ---------- petals ----------
    let petals = []
    let count = 30
    const rand = (a, b) => a + Math.random() * (b - a)

    const spawn = (p, warm) => {
      const v = getView()
      const pts = spawnPoints.map((s) => v.toScreen(s.x, s.y))
      const origin = pts[(Math.random() * pts.length) | 0]
      const scale = Math.min(1.25, Math.max(0.7, W / 900))
      p.x = origin.x + rand(-22, 22) * scale
      p.y = origin.y + rand(-14, 24) * scale
      p.sprite = sprites[(Math.random() * sprites.length) | 0]
      p.sizeScale = rand(0.8, 1.15) * Math.min(1.25, Math.max(0.78, W / 1000))
      p.fall = rand(16, 40) * (0.8 + p.sizeScale * 0.3) // px/s base fall
      p.drag = rand(0.55, 1.15) // how strongly wind carries it
      p.vx = rand(-4, 12)
      p.vy = 0
      p.phase = rand(0, Math.PI * 2)
      p.freq = rand(0.5, 1.5)
      p.sway = rand(10, 34)
      p.rot = rand(0, Math.PI * 2)
      p.spin = rand(-1.3, 1.3)
      p.flipPhase = rand(0, Math.PI * 2)
      p.flipFreq = rand(1.1, 3.2)
      p.alpha = rand(0.72, 1)
      p.life = 0
      p.groundY = H * rand(0.9, 0.97)
      p.fade = 1
      p.dead = false
      p.wait = warm ? 0 : rand(0, 2.5)
      return p
    }

    const wind = (t, y) => {
      const breeze = 20 + 13 * Math.sin(t * 0.21 + y * 0.002)
      const eddy = 8 * Math.sin(t * 0.63 + 1.7 + y * 0.004)
      const gust = 26 * Math.pow(Math.max(0, Math.sin(t * 0.095 + 0.6)), 3)
      return breeze + eddy + gust
    }

    let T = 0
    const step = (p, dt) => {
      if (p.wait > 0) {
        p.wait -= dt
        return
      }
      p.life += dt
      const w = wind(T, p.y) * p.drag
      p.vx += (w - p.vx) * Math.min(1, dt * 0.9)
      // sideways flutter makes the path curve
      const flutter = Math.sin(p.phase + T * p.freq * 1.7)
      const targetVy = p.fall + 10 * Math.sin(p.phase * 1.3 + T * p.freq * 2.1) + 0.12 * w
      p.vy += (targetVy - p.vy) * Math.min(1, dt * 1.6)
      p.x += (p.vx + flutter * p.sway) * dt
      p.y += p.vy * dt
      p.rot += (p.spin + 0.9 * Math.sin(T * p.freq + p.phase)) * dt
      if (p.y > p.groundY) p.fade -= dt * 1.6
      if (p.fade <= 0 || p.x > W + 60 || p.x < -60) p.dead = true
    }

    const draw = (p) => {
      if (p.wait > 0) return
      const flip = 0.28 + 0.72 * Math.abs(Math.cos(p.flipPhase + T * p.flipFreq))
      const fadeIn = Math.min(1, p.life / 0.6)
      ctx.globalAlpha = p.alpha * Math.max(0, p.fade) * fadeIn
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.scale(flip, 1)
      const sw = (p.sprite.width / dpr) * p.sizeScale
      const sh = (p.sprite.height / dpr) * p.sizeScale
      ctx.drawImage(p.sprite, -sw / 2, -sh / 2, sw, sh)
    }

    const build = () => {
      sprites = []
      for (const size of SIZES) for (const col of PINKS) sprites.push(makeSprite(size, col, dpr))
      const area = W * H
      count = Math.max(20, Math.min(60, Math.round(area / 16000)))
      if (calm) count = Math.round(count * 0.65)
      petals = Array.from({ length: count }, () => spawn({}, true))
      // warm start: let them already be in mid-air when the page opens
      const wasT = T
      for (let i = 0; i < 90; i++) {
        T += 0.1
        petals.forEach((p) => {
          if (p.life < rand(0, 12)) step(p, 0.1)
        })
      }
      T = wasT + 9
    }

    const clear = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }

    const drawStatic = () => {
      clear()
      const prev = Math.random
      let s = 7
      Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
      const v = getView()
      const pts = spawnPoints.map((q) => v.toScreen(q.x, q.y))
      for (let i = 0; i < 26; i++) {
        const o = pts[(Math.random() * pts.length) | 0]
        const p = spawn({}, true)
        p.x = o.x + (Math.random() - 0.3) * 120
        p.y = o.y + Math.random() * H * 0.5
        p.wait = 0
        p.life = 5
        p.fade = 1
        draw(p)
      }
      Math.random = prev
    }

    const cleanupFit = fitCanvas(canvas, (w, h, d) => {
      W = w
      H = h
      dpr = d
      build()
      if (!stateRef.current.running) drawStatic()
    })

    // ---------- loop (driven by the shared scheduler) ----------
    const speed = calm ? 0.7 : 1
    let unsub = null
    const tick = (dtRaw) => {
      const dt = dtRaw * speed
      T += dt
      clear()
      // adaptive quality: slow phones simulate/draw fewer petals
      const n = Math.max(10, Math.round(petals.length * getQuality()))
      for (let i = 0; i < n; i++) {
        const p = petals[i]
        step(p, dt)
        if (p.dead) spawn(p, false)
        draw(p)
      }
      ctx.globalAlpha = 1
    }
    stateRef.current.running = false
    stateRef.current.start = () => {
      if (unsub) return
      stateRef.current.running = true
      unsub = subscribe(tick)
    }
    stateRef.current.stop = () => {
      stateRef.current.running = false
      if (unsub) {
        unsub()
        unsub = null
      }
    }
    stateRef.current.redraw = drawStatic

    return () => {
      stateRef.current.stop()
      stateRef.current.start = stateRef.current.stop = null
      cleanupFit()
    }
  }, [getView, spawnPoints, reduced, calm])

  useEffect(() => {
    const s = stateRef.current
    if (active) s.start && s.start()
    else {
      s.stop && s.stop()
      if (reduced) s.redraw && s.redraw()
    }
  }, [active, reduced])

  return (
    <div ref={wrapRef} className="petals" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
