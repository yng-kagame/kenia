import { HEART_PATH, HEART_BOX } from '../lib/heart.js'
import { useReveal } from '../lib/hooks.js'
import portrait from '../assets/owena-main.webp'

export default function HeartPortrait() {
  const [ref, seen] = useReveal(0.25)
  const { x, y, w, h } = HEART_BOX
  const cx = x + w / 2
  const cy = y + h / 2
  const inner = `translate(${cx} ${cy}) scale(0.955) translate(${-cx} ${-cy})`
  return (
    <figure ref={ref} className={`heart-portrait${seen ? ' is-in' : ''}`}>
      <svg viewBox="0.9 1.9 22.2 20.6" role="img" aria-labelledby="heart-title">
        <title id="heart-title">A portrait of Owena inside a heart</title>
        <defs>
          <clipPath id="heart-clip">
            <path d={HEART_PATH} />
          </clipPath>
        </defs>
        {/* outer fine line, then a warm ivory rim */}
        <path d={HEART_PATH} fill="none" stroke="#c9a56a" strokeWidth="1.72" strokeLinejoin="round" />
        <path d={HEART_PATH} fill="#f7f1e5" stroke="#f7f1e5" strokeWidth="1.4" strokeLinejoin="round" />
        <g clipPath="url(#heart-clip)">
          <image
            href={portrait}
            x={x}
            y={y}
            width={w}
            height={h}
            preserveAspectRatio="xMidYMid slice"
          />
        </g>
        {/* hairline set just inside the rim */}
        <path d={HEART_PATH} transform={inner} fill="none" stroke="#f7f1e5" strokeOpacity=".75" strokeWidth=".09" />
      </svg>
    </figure>
  )
}
