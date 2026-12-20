// One shared requestAnimationFrame loop for every canvas animation.
//
//  - a single rAF, no competing loops
//  - every subscriber gets a timestamp-based `dt` in seconds (clamped), so speed
//    is identical on 30 Hz (iOS Low Power), 60 Hz and 120 Hz screens
//  - pauses while the tab is hidden, resumes on visibilitychange / pageshow / focus
//  - watchdog: if the browser silently drops the pending frame (seen after
//    bfcache restores and app switches in some mobile webviews) it re-arms itself
//  - a subscriber that throws cannot stop the others
//  - adaptive quality: if the device runs below ~24 fps the quality factor drops
//    (components use it to draw fewer particles) and recovers when it speeds up

const subs = new Map() // fn -> consecutive error count
let raf = 0
let last = 0
let lastWall = 0
let ema = 1 / 60
let quality = 1
let slowFor = 0
let fastFor = 0
let frames = 0
let started = false

const hidden = () => typeof document !== 'undefined' && document.hidden

function loop(now) {
  raf = 0
  if (hidden() || subs.size === 0) {
    last = 0
    return
  }
  lastWall = performance.now()
  frames++
  const raw = last ? (now - last) / 1000 : 1 / 60
  last = now
  // after a stall (app switch, throttling) don't fast-forward the animation
  const dt = raw > 0.25 ? 1 / 60 : Math.min(raw, 0.05)

  if (raw < 0.25) {
    ema += (raw - ema) * 0.06
    if (ema > 0.042) {
      slowFor += raw
      fastFor = 0
      if (slowFor > 1.2 && quality > 0.45) {
        quality = Math.max(0.45, quality - 0.15)
        slowFor = 0
      }
    } else if (ema < 0.03) {
      fastFor += raw
      slowFor = 0
      if (fastFor > 4 && quality < 1) {
        quality = Math.min(1, quality + 0.15)
        fastFor = 0
      }
    } else {
      slowFor = fastFor = 0
    }
  }

  for (const [fn, errs] of [...subs]) {
    try {
      fn(dt, now)
      if (errs) subs.set(fn, 0)
    } catch (e) {
      console.error('[scheduler] subscriber error', e)
      if (errs + 1 >= 5) subs.delete(fn)
      else subs.set(fn, errs + 1)
    }
  }
  if (subs.size && !hidden()) raf = requestAnimationFrame(loop)
}

function arm() {
  if (raf || !subs.size || hidden()) return
  last = 0
  lastWall = performance.now()
  raf = requestAnimationFrame(loop)
}

function init() {
  if (started || typeof window === 'undefined') return
  started = true
  document.addEventListener('visibilitychange', () => {
    if (hidden()) {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      last = 0
    } else {
      arm()
    }
  })
  window.addEventListener('pageshow', arm)
  window.addEventListener('focus', arm)
  // watchdog
  setInterval(() => {
    if (!subs.size || hidden()) return
    if (!raf) arm()
    else if (performance.now() - lastWall > 2000) {
      cancelAnimationFrame(raf)
      raf = 0
      arm()
    }
  }, 1000)
}

export function subscribe(fn) {
  init()
  if (!subs.has(fn)) subs.set(fn, 0)
  arm()
  return () => {
    subs.delete(fn)
  }
}

export const getQuality = () => quality

export function getStats() {
  return {
    subscribers: subs.size,
    running: !!raf,
    fps: Math.round(1 / ema),
    quality: Math.round(quality * 100) / 100,
    frames,
    hidden: hidden(),
  }
}

if (typeof window !== 'undefined') window.__animStats = getStats
