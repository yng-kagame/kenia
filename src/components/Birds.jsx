// Small birds crossing the sky. Wing flap is native SVG (SMIL), so there is
// no JS and nothing to break after a build.
const FLOCK = [
  { top: '15%', size: 40, dur: 46, delay: -6, flap: 0.95 },
  { top: '10%', size: 30, dur: 52, delay: -4, flap: 0.8 },
  { top: '23%', size: 24, dur: 61, delay: -31, flap: 0.75 },
  { top: '30%', size: 36, dur: 70, delay: -48, flap: 1.05 },
  { top: '8%', size: 22, dur: 58, delay: -19, flap: 0.7 },
]
const UP = 'M1 9Q8 0 14 8Q20 0 27 9'
const DOWN = 'M1 4Q8 11 14 8Q20 11 27 4'

export default function Birds({ animated = true }) {
  return (
    <div className="birds" aria-hidden="true">
      {FLOCK.map((b, i) => (
        <div
          key={i}
          className={animated ? 'bird bird--fly' : 'bird'}
          style={{ '--top': b.top, '--dur': `${b.dur}s`, '--delay': `${b.delay}s`, left: animated ? undefined : `${18 + i * 17}%` }}
        >
          <svg viewBox="0 0 28 14" width={b.size} height={b.size / 2} fill="none">
            <path d={UP} stroke="#2b3742" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              {animated && (
                <animate
                  attributeName="d"
                  dur={`${b.flap}s`}
                  repeatCount="indefinite"
                  calcMode="spline"
                  keyTimes="0;0.5;1"
                  keySplines=".45 0 .55 1;.45 0 .55 1"
                  values={`${UP};${DOWN};${UP}`}
                />
              )}
            </path>
          </svg>
        </div>
      ))}
    </div>
  )
}
