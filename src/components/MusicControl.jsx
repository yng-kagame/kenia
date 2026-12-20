export default function MusicControl({ playing, blocked, onToggle }) {
  const label = playing ? 'Pause the music' : 'Play the music'
  return (
    <div className="music">
      {blocked && !playing && (
        <span className="music__hint" role="status">
          Tap to play her song
        </span>
      )}
      <button
        type="button"
        className={`music__btn${playing ? ' is-playing' : ''}`}
        onClick={onToggle}
        aria-label={label}
        aria-pressed={playing}
        title={label}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <g className="eq" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line className="eq__bar eq__bar--1" x1="6" x2="6" y1="19" y2="5" />
            <line className="eq__bar eq__bar--2" x1="10.7" x2="10.7" y1="19" y2="5" />
            <line className="eq__bar eq__bar--3" x1="15.4" x2="15.4" y1="19" y2="5" />
            <line className="eq__bar eq__bar--4" x1="20" x2="20" y1="19" y2="5" />
          </g>
          {!playing && <path d="M3.5 20.5L20.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="eq__slash" />}
        </svg>
      </button>
    </div>
  )
}
