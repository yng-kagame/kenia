// Motion policy.
//
// Every animation on this page is ambient and decorative (petals, birds, hearts,
// fireworks). On phones the OS "reduce motion" / "remove animations" switch is
// often on (Android battery saver, iOS Reduce Motion), and the previous version
// treated that as "freeze everything", which looked like a bug.
//
// New behaviour:
//   full   - default
//   calm   - OS asks for reduced motion: everything still moves, but slower,
//            with fewer particles and plain fade-ins (no blur / zoom / slide)
//   static - only if STRICT_REDUCED_MOTION is set to true: fully frozen
//
// Set STRICT_REDUCED_MOTION = true to restore the old "freeze everything" rule.
export const STRICT_REDUCED_MOTION = false
export const REDUCE_QUERY = '(prefers-reduced-motion: reduce)'

export function prefersReduce() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(REDUCE_QUERY).matches
}

export function motionMode() {
  if (!prefersReduce()) return 'full'
  return STRICT_REDUCED_MOTION ? 'static' : 'calm'
}

export function applyMotionPolicy() {
  const root = document.documentElement
  const set = () => {
    root.dataset.motion = motionMode()
  }
  set()
  if (window.matchMedia) {
    const mq = window.matchMedia(REDUCE_QUERY)
    mq.addEventListener ? mq.addEventListener('change', set) : mq.addListener(set)
  }
}
