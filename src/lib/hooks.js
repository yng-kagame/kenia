import { useEffect, useRef, useState } from 'react'
import { motionMode } from './motion.js'

function useMotionMode() {
  const [mode, setMode] = useState(() => motionMode())
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setMode(motionMode())
    mq.addEventListener ? mq.addEventListener('change', on) : mq.addListener(on)
    return () => (mq.removeEventListener ? mq.removeEventListener('change', on) : mq.removeListener(on))
  }, [])
  return mode
}

// true only when the project is switched to the strict "freeze everything" rule
export const useStaticMotion = () => useMotionMode() === 'static'
// true when the OS asked for reduced motion: animations stay but run gentler
export const useCalmMotion = () => useMotionMode() === 'calm'

// Flips to true once the element has scrolled into view (and stays true).
export function useReveal(threshold = 0.2) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (!('IntersectionObserver' in window)) {
      setSeen(true)
      return undefined
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold, rootMargin: '0px 0px -6% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])
  return [ref, seen]
}

// Tracks whether an element is on screen (both directions).
export function useInView(ref, rootMargin = '0px') {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (!('IntersectionObserver' in window)) {
      setInView(true)
      return undefined
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, rootMargin])
  return inView
}

export function useDocumentVisible() {
  const [visible, setVisible] = useState(() => (typeof document === 'undefined' ? true : !document.hidden))
  useEffect(() => {
    const on = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return visible
}

// Sizes a canvas to its parent, DPR-aware, and reports changes.
export function fitCanvas(canvas, onResize) {
  const parent = canvas.parentElement
  const apply = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(1, parent.clientWidth)
    const h = Math.max(1, parent.clientHeight)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    onResize && onResize(w, h, dpr)
  }
  apply()
  let ro = null
  if ('ResizeObserver' in window) {
    ro = new ResizeObserver(apply)
    ro.observe(parent)
  } else {
    window.addEventListener('resize', apply)
  }
  return () => {
    ro ? ro.disconnect() : window.removeEventListener('resize', apply)
  }
}
