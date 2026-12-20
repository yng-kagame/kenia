import { useRef } from 'react'
import Hero from './components/Hero.jsx'
import FallingPhotos from './components/FallingPhotos.jsx'
import HeartPortrait from './components/HeartPortrait.jsx'
import Letter from './components/Letter.jsx'
import Fireworks from './components/Fireworks.jsx'
import MusicControl from './components/MusicControl.jsx'
import DebugPanel from './components/DebugPanel.jsx'
import { useBackgroundMusic } from './lib/useBackgroundMusic.js'
import { useReveal } from './lib/hooks.js'
import song from './assets/sure-thing.mp3'

function Greeting() {
  const [ref, seen] = useReveal(0.3)
  return (
    <h2 ref={ref} className={`greeting${seen ? ' is-in' : ''}`}>
      To you ma cherieeeee
    </h2>
  )
}

function Finale() {
  const [ref, seen] = useReveal(0.35)
  return (
    <section className="finale" aria-label="Fireworks">
      <Fireworks />
      <p ref={ref} className={`finale__line${seen ? ' is-in' : ''}`}>
        Happy birthday, Owena
      </p>
    </section>
  )
}

export default function App() {
  const audioRef = useRef(null)
  const nightRef = useRef(null)
  const { playing, blocked, toggle } = useBackgroundMusic(audioRef)

  return (
    <>
      <audio ref={audioRef} src={song} preload="auto" loop playsInline />
      <MusicControl playing={playing} blocked={blocked} onToggle={toggle} />
      {/\bdebug\b/.test(window.location.search + window.location.hash) && <DebugPanel />}

      <main>
        <Hero />

        <div className="night" ref={nightRef}>
          <FallingPhotos sectionRef={nightRef} />
          <section id="surprise" className="surprise">
            <Greeting />
            <HeartPortrait />
            <Letter />
          </section>
          <Finale />
        </div>
      </main>
    </>
  )
}
