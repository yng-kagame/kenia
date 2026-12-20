import { useEffect, useRef } from 'react'
import { HEART_PATH, HEART_BOX } from '../lib/heart.js'
import { useCalmMotion, useStaticMotion } from '../lib/hooks.js'
import { getQuality, subscribe } from '../lib/scheduler.js'
import photoA from '../assets/memory-a.webp'
import photoB from '../assets/memory-b.webp'
import photoC from '../assets/memory-c.webp'

// Tiny heart-shaped photographs drifting down behind the content, like snow.
// A fixed viewport canvas (cheap, whatever the page height) driven by the shared
// scheduler. It fades in as the night section rises and idles when off screen.

const SOURCES = [photoA, photoB, photoC]
const SIZES = [26, 34, 44, 56] // css px, width of each heart

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function makeSprite(img, size, dpr) {
  const px = Math.round(size * dpr)
  const pad = Math.ceil(2.5 * dpr)
  const W = px + pad * 2
  const H = Math.round((px * HEART_BOX.h) / HEART_BOX.w) + pad * 2
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const k = px / HEART_BOX.w
  g.translate(pad, pad)
  g.scale(k, k)
  g.translate(-HEART_BOX.x, -HEART_BOX.y)
  const path = new Path2D(HEART_PATH)
  g.save()
  g.clip(path)
  const bw = HEART_BOX.w
  const bh = HEART_BOX.h
  const ir = img.width / img.height
  const br = bw / bh
  let dw
  let dh
  if (ir > br) {
    dh = bh
    dw = bh * ir
  } else {
    dw = bw
    dh = bw / ir
  }
  g.drawImage(img, HEART_BOX.x + (bw - dw) / 2, HEART_BOX.y + (bh - dh) / 2, dw, dh)
  g.restore()
  g.lineJoin = 'round'
  g.lineWidth = (2.2 * dpr) / k
  g.strokeStyle = 'rgba(250,246,238,.96)'
  g.stroke(path)
  return c
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export default function FallingPhotos({ sectionRef }) {
  const canvasRef = useRef(null)
  const staticMode = useStaticMotion()
  const calm = useCalmMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const section = sectionRef.current
    if (!canvas || !section) return undefined
    const ctx = canvas.getContext('2d')

    let dead = false
    let dpr = 1
    let W = 0
    let H = 0
    let sprites = [] // [ [sprite per size] per image ]
    let images = []
    let hearts = []
    let T = 0
    let unsub = null
    let emptied = false
    const speed = calm ? 0.7 : 1

    const rand = (a, b) => a + Math.random() * (b - a)
    const isSmall = () => W < 640
    const heartCount = () => Math.round((isSmall() ? 11 : 18) * (calm ? 0.7 : 1))

    const place = (h, initial) => {
      const colW = W / hearts.length
      h.x0 = (h.slot + rand(0.1, 0.9)) * colW
      h.y = initial ? rand(-H * 0.1, H * 1.05) : rand(-90, -30)
      h.size = (Math.random() * SIZES.length) | 0
      h.img = (Math.random() * sprites.length) | 0
      h.speed = rand(18, 46) * (0.7 + h.size * 0.18)
      h.amp = rand(10, 30)
      h.freq = rand(0.25, 0.6)
      h.phase = rand(0, Math.PI * 2)
      h.tilt = rand(-0.5, 0.5)
      h.tiltAmp = rand(0.12, 0.4)
      h.tiltFreq = rand(0.3, 0.8)
      h.spin = rand(-0.12, 0.12)
      h.alpha = 0.55 + h.size * 0.1
      h.rot0 = rand(-0.6, 0.6)
      return h
    }

    const build = () => {
      const n = heartCount()
      hearts = Array.from({ length: n }, (_, i) => ({ slot: i }))
      hearts.forEach((h) => place(h, true))
    }

    const clear = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }

    const draw = (h, fade) => {
      const sp = sprites[h.img] && sprites[h.img][h.size]
      if (!sp) return
      const sw = sp.width / dpr
      const sh = sp.height / dpr
      const x = h.x0 + Math.sin(h.phase + T * h.freq) * h.amp
      // keep the centre column calmer so the heading and letter stay clear
      const cx = W / 2
      const half = Math.min(W * 0.34, 300)
      const keep = 0.42 + 0.58 * smooth(half * 0.35, half, Math.abs(x - cx))
      ctx.globalAlpha = h.alpha * fade * keep
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.translate(x, h.y)
      ctx.rotate(h.rot0 + h.tilt + Math.sin(h.phase + T * h.tiltFreq) * h.tiltAmp + h.spin * T)
      ctx.drawImage(sp, -sw / 2, -sh / 2, sw, sh)
    }

    const progress = () => {
      const r = section.getBoundingClientRect()
      const vh = window.innerHeight
      const inFade = 1 - smooth(vh * 0.15, vh * 0.95, r.top)
      const outFade = smooth(-vh * 0.2, vh * 0.3, r.bottom)
      return Math.min(inFade, outFade)
    }

    const tick = (dtRaw) => {
      if (!hearts.length) return
      const fade = progress()
      if (fade <= 0.001) {
        if (!emptied) {
          clear()
          emptied = true
        }
        return
      }
      emptied = false
      const dt = dtRaw * speed
      T += dt
      clear()
      // adaptive quality: slow phones draw fewer hearts
      const n = Math.max(6, Math.round(hearts.length * getQuality()))
      for (let i = 0; i < n && i < hearts.length; i++) {
        const h = hearts[i]
        h.y += h.speed * dt
        if (h.y > H + 70) place(h, false)
        draw(h, fade)
      }
      ctx.globalAlpha = 1
    }

    const drawStatic = () => {
      clear()
      const fade = progress()
      if (fade <= 0.001) return
      hearts.forEach((h) => draw(h, fade))
    }
    const onScrollStatic = () => drawStatic()

    const rebuildSprites = async () => {
      if (!images.length) images = (await Promise.all(SOURCES.map(loadImage))).filter(Boolean)
      sprites = images.map((img) => SIZES.map((s) => makeSprite(img, s, dpr)))
    }

    // Size the canvas to the viewport. On phones the URL bar collapsing changes
    // innerHeight constantly while scrolling; height-only changes just grow the
    // canvas (never shrink/reset it), so scrolling never wipes or rebuilds anything.
    const measure = () => {
      const nw = window.innerWidth
      const nh = window.innerHeight
      const nd = Math.min(window.devicePixelRatio || 1, 2)
      const widthChanged = nw !== W
      const dprChanged = nd !== dpr
      if (!widthChanged && !dprChanged && nh <= H && nh > H - 220) return { changed: false }
      const prevSmall = W ? isSmall() : null
      W = nw
      H = widthChanged ? nh : Math.max(nh, H)
      dpr = nd
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = W + 'px'
      canvas.style.height = H + 'px'
      return { changed: true, rebuild: dprChanged || prevSmall !== isSmall() || !hearts.length, widthChanged }
    }

    let resizeTimer = 0
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(async () => {
        if (dead) return
        const r = measure()
        if (!r.changed) return
        if (r.rebuild) {
          await rebuildSprites()
          if (dead) return
          build()
        } else if (hearts.length) {
          hearts.forEach((h) => (h.x0 = ((h.slot + 0.5) * W) / hearts.length))
        }
        if (staticMode) drawStatic()
      }, 120)
    }

    measure()
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)

    rebuildSprites().then(() => {
      if (dead || !sprites.length) return
      build()
      if (staticMode) {
        drawStatic()
        window.addEventListener('scroll', onScrollStatic, { passive: true })
      } else {
        unsub = subscribe(tick)
      }
    })

    return () => {
      dead = true
      clearTimeout(resizeTimer)
      if (unsub) unsub()
      unsub = null
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
      window.removeEventListener('scroll', onScrollStatic)
    }
  }, [sectionRef, staticMode, calm])

  return <canvas ref={canvasRef} className="falling-photos" aria-hidden="true" />
}
