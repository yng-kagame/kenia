import { useEffect, useState } from 'react'
import { prefersReduce, STRICT_REDUCED_MOTION } from '../lib/motion.js'

// Only rendered when the address ends with ?debug  (e.g. https://your-site.vercel.app/?debug).
// Shows whether animations are really running on THIS device.
export default function DebugPanel() {
  const [text, setText] = useState('')
  useEffect(() => {
    let lastFrames = 0
    let lastT = performance.now()
    const id = setInterval(() => {
      const st = window.__animStats ? window.__animStats() : {}
      const now = performance.now()
      const live = Math.round(((st.frames - lastFrames) * 1000) / (now - lastT))
      lastFrames = st.frames
      lastT = now
      const cv = [...document.querySelectorAll('canvas')].map((c) => `${c.width}x${c.height}`).join(' ')
      setText(
        [
          `OS reduce-motion: ${prefersReduce() ? 'ON' : 'off'}  mode: ${document.documentElement.dataset.motion}${STRICT_REDUCED_MOTION ? ' (strict)' : ''}`,
          `loop running: ${st.running ? 'YES' : 'no'}  subscribers: ${st.subscribers}  live fps: ${live}`,
          `quality: ${st.quality}  frames: ${st.frames}  tab hidden: ${st.hidden}`,
          `viewport: ${innerWidth}x${innerHeight} @${devicePixelRatio}x`,
          `canvases: ${cv}`,
        ].join('\n'),
      )
    }, 500)
    return () => clearInterval(id)
  }, [])
  return <pre className="debug-panel">{text}</pre>
}
