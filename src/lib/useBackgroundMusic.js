import { useCallback, useEffect, useRef, useState } from 'react'

// One <audio> element for the whole page. We try to start it immediately; if
// the browser refuses (autoplay policy), the first real interaction starts it.
// It never restarts on scroll, never double-starts, and respects a manual pause.
const GESTURES = ['pointerdown', 'pointerup', 'mousedown', 'touchend', 'click', 'keydown']

export function useBackgroundMusic(audioRef) {
  const [playing, setPlaying] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const userPaused = useRef(false)
  const startedByGestureAt = useRef(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return undefined
    audio.loop = true

    const onPlay = () => {
      setPlaying(true)
      setBlocked(false)
    }
    const onPause = () => setPlaying(false)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)

    let removed = false
    const removeGestures = () => {
      if (removed) return
      removed = true
      GESTURES.forEach((t) => window.removeEventListener(t, onGesture, true))
    }
    function onGesture(e) {
      if (userPaused.current) return
      if (!audio.paused) {
        removeGestures()
        return
      }
      startedByGestureAt.current = performance.now()
      const p = audio.play()
      if (p && p.then) {
        p.then(removeGestures).catch(() => {
          /* still blocked: keep listening for the next gesture */
        })
      }
    }

    // 1) try immediately
    const first = audio.play()
    if (first && first.then) {
      first.then(removeGestures).catch(() => setBlocked(true))
    }
    // 2) otherwise start on the first interaction
    GESTURES.forEach((t) => window.addEventListener(t, onGesture, true))

    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      removeGestures()
    }
  }, [audioRef])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    // The tap that unlocked the music also lands on the button: don't undo it.
    if (performance.now() - startedByGestureAt.current < 600) return
    if (audio.paused) {
      userPaused.current = false
      audio.play().catch(() => setBlocked(true))
    } else {
      userPaused.current = true
      audio.pause()
    }
  }, [audioRef])

  return { playing, blocked, toggle }
}
