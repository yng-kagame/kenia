import { LETTER } from '../letter.js'
import { useReveal } from '../lib/hooks.js'

function Sprig() {
  // A tiny blossom flanked by two fine lines. Pure SVG, no emoji.
  return (
    <svg className="letter__sprig" viewBox="0 0 120 20" width="120" height="20" aria-hidden="true">
      <path d="M2 10h44M74 10h44" stroke="currentColor" strokeWidth=".8" strokeLinecap="round" opacity=".55" />
      <g transform="translate(60 10)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-4.4" rx="2.9" ry="4.2" transform={`rotate(${a})`} fill="#e9a3b4" />
        ))}
        <circle r="1.7" fill="#c9a56a" />
      </g>
    </svg>
  )
}

export default function Letter() {
  const [ref, seen] = useReveal(0.12)
  return (
    <article ref={ref} className={`letter${seen ? ' is-in' : ''}`} aria-label="A birthday letter for Owena">
      <Sprig />
      <p className="letter__text" lang="en">
        {LETTER}
      </p>
      <Sprig />
    </article>
  )
}
