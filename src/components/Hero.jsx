import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import SakuraTree, { TREE } from './SakuraTree.jsx'
import PetalField from './PetalField.jsx'
import Birds from './Birds.jsx'
import ScrollCue from './ScrollCue.jsx'
import { useStaticMotion } from '../lib/hooks.js'
import { BLOSSOM_COLORS } from '../lib/sakuraTree.js'
import { farHills, midHills, nearHills, mountain, mountainSnow } from '../lib/landscape.js'

const WORLD_H = 900
const WORLD_Y0 = 50 // world is shifted up a little so the bench clears the scroll cue
const MIN_VW = 680 // narrowest slice of the world we show (tree stays large on phones)

function computeView(w, h) {
  const vw = Math.max(MIN_VW, (WORLD_H * w) / h)
  const scale = Math.min(w / vw, h / WORLD_H)
  const ox = (w - vw * scale) / 2
  // the crown is a little heavier on the left, so narrow screens centre slightly left of the trunk
  const cx = 500 - 20 * Math.min(1, Math.max(0, (1000 - vw) / 300))
  const vx0 = cx - vw / 2
  const oy = h - WORLD_H * scale
  return {
    vw,
    vx0,
    scale,
    toScreen: (x, y) => ({ x: (x - vx0) * scale + ox, y: (y - WORLD_Y0) * scale + oy }),
  }
}

export default function Hero() {
  const ref = useRef(null)
  const reduced = useStaticMotion()
  const [view, setView] = useState({ vw: 1000, x: 0 })
  const viewRef = useRef(computeView(1000, 900))

  useLayoutEffect(() => {
    const el = ref.current
    const measure = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      viewRef.current = computeView(w, h)
      setView({ vw: viewRef.current.vw, x: viewRef.current.vx0 })
    }
    measure()
    if (!('ResizeObserver' in window)) {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const vw = view.vw
  const viewX = view.x
  const getView = useCallback(() => viewRef.current, [])
  const spawnPoints = useMemo(() => TREE.spawnPoints, [])

  return (
    <section className="hero" ref={ref} aria-label="A cherry blossom tree">
      <h1 className="sr-only">For Owena</h1>

      <div className="clouds" aria-hidden="true">
        <span className="cloud cloud--a" />
        <span className="cloud cloud--b" />
        <span className="cloud cloud--c" />
      </div>

      <svg
        className="scene"
        viewBox={`${viewX} ${WORLD_Y0} ${vw} ${WORLD_H}`}
        preserveAspectRatio="xMidYMax meet"
        role="img"
        aria-label="A large cherry blossom tree with a black bench beneath it"
      >
        <defs>
          <linearGradient id="trunkGrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#120e0d" />
            <stop offset="0.6" stopColor="#1d1715" />
            <stop offset="1" stopColor="#2b2220" />
          </linearGradient>
          <linearGradient id="mist" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#eaf3f4" stopOpacity="0" />
            <stop offset="0.45" stopColor="#eaf3f4" stopOpacity=".8" />
            <stop offset="1" stopColor="#eaf3f4" stopOpacity=".8" />
          </linearGradient>
          <linearGradient id="grass" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="780" y2="985">
            <stop offset="0" stopColor="#8aa87f" />
            <stop offset="0.55" stopColor="#628163" />
            <stop offset="1" stopColor="#3b5444" />
          </linearGradient>
          <radialGradient id="softShadow">
            <stop offset="0" stopColor="#1d2f23" stopOpacity=".38" />
            <stop offset="1" stopColor="#1d2f23" stopOpacity="0" />
          </radialGradient>
          <g id="sk-flower">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-4.2" rx="3" ry="4.4" transform={`rotate(${a})`} fill="#fff4f6" />
            ))}
            <circle r="1.5" fill={BLOSSOM_COLORS[3]} />
          </g>
        </defs>

        {/* distant mountain and hills */}
        <path d={mountain} fill="#b7d0e2" opacity=".8" />
        <path d={mountainSnow} fill="#f2f8fb" opacity=".9" />
        <rect x="-2200" y="640" width="5400" height="170" fill="url(#mist)" />
        <path d={farHills} fill="#b4cfc0" opacity=".85" />
        <path d={midHills} fill="#98b890" />
        <path d={nearHills} fill="url(#grass)" />

        <SakuraTree animated={!reduced} />
      </svg>

      <Birds animated={!reduced} />
      <PetalField getView={getView} spawnPoints={spawnPoints} />
      <ScrollCue targetId="surprise" />
    </section>
  )
}
