export default function ScrollCue({ targetId }) {
  const go = () => {
    const el = document.getElementById(targetId)
    if (!el) return
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }
  return (
    <button type="button" className="scroll-cue" onClick={go} aria-label="Scroll down to the birthday surprise">
      <span className="scroll-cue__line" aria-hidden="true">
        <span className="scroll-cue__dot" />
      </span>
      <svg className="scroll-cue__chevron" viewBox="0 0 20 10" width="20" height="10" aria-hidden="true">
        <path d="M2 2l8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
