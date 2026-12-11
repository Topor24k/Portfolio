import { useEffect, useId, useRef, useState } from 'react'
import { VIDEO_SOUND_EVENT } from './videoSound'
import './project-video.css'

// Clicks and key presses on the controls must not reach the card (which opens the project) or the
// project page's arrow-key shortcuts for the gallery. Escape still closes the project page.
const keepInside = (event) => { if (event.key !== 'Escape') event.stopPropagation() }

const PlayIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
const PauseIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
const SoundOnIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
    <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
  </svg>
)
const SoundOffIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
    <path d="m15.5 9.5 5 5m0-5-5 5" />
  </svg>
)
const FullscreenIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </svg>
)

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const whole = Math.floor(seconds)
  const h = Math.floor(whole / 3600)
  const m = Math.floor((whole % 3600) / 60)
  const s = String(whole % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

// A project's video, shown whole and exactly as uploaded (never cropped, compressed or trimmed).
//  - variant "card": the folder card's cover. Starts muted, with pause and sound buttons in the corner.
//  - variant "feature": the project page. Tries to start with sound (the visitor just clicked to open the
//    project); if the browser refuses, it plays muted. Adds a seek bar, the time and fullscreen.
// It plays while on screen and pauses when scrolled away; a video the visitor paused stays paused.
// Only one video plays sound at a time, and the background music waits while one does.
export default function ProjectVideo({ src, poster, name, variant = 'card' }) {
  const feature = variant === 'feature'
  const frameRef = useRef(null)
  const videoRef = useRef(null)
  const pausedByVisitor = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [time, setTime] = useState({ current: 0, duration: 0 })
  const id = useId()

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = true
    pausedByVisitor.current = false
    let trySound = feature
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    const start = () => {
      if (!trySound) { video.play().catch(() => {}); return }
      trySound = false
      video.muted = false
      video.play().catch(() => {
        // The browser wants a tap before playing sound: play silently, the sound button is one tap away.
        video.muted = true
        video.play().catch(() => {})
      })
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause()
      else if (!pausedByVisitor.current && !reduced.matches) start()
    }, { threshold: 0.25 })
    observer.observe(video)

    const onOtherSound = (event) => {
      if (event.detail.on && event.detail.id !== id) video.muted = true
    }
    window.addEventListener(VIDEO_SOUND_EVENT, onOtherSound)
    return () => { observer.disconnect(); window.removeEventListener(VIDEO_SOUND_EVENT, onOtherSound) }
  }, [src, id, feature])

  // Tell the page whenever this video is (or stops being) audible.
  const audible = playing && !muted
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(VIDEO_SOUND_EVENT, { detail: { id, on: audible } }))
    return () => { if (audible) window.dispatchEvent(new CustomEvent(VIDEO_SOUND_EVENT, { detail: { id, on: false } })) }
  }, [audible, id])

  const togglePlay = (event) => {
    event.stopPropagation()
    const video = videoRef.current
    if (video.paused) { pausedByVisitor.current = false; video.play().catch(() => {}) }
    else { pausedByVisitor.current = true; video.pause() }
  }

  const toggleSound = (event) => {
    event.stopPropagation()
    const video = videoRef.current
    const turnOn = video.muted
    video.muted = !turnOn
    // Turning the sound on means "I want to hear this", so start it if it was paused.
    if (turnOn && video.paused) { pausedByVisitor.current = false; video.play().catch(() => {}) }
  }

  const toggleFullscreen = (event) => {
    event.stopPropagation()
    const frame = frameRef.current
    const video = videoRef.current
    if (document.fullscreenElement) document.exitFullscreen?.()
    else if (frame.requestFullscreen) frame.requestFullscreen().catch(() => {})
    else video.webkitEnterFullscreen?.() // iPhone Safari only lets the video itself go fullscreen
  }

  const syncTime = () => {
    const video = videoRef.current
    setTime({ current: video.currentTime, duration: video.duration })
  }

  // Some files don't say how long they are until the browser has read them; until then there's nothing to seek.
  const duration = Number.isFinite(time.duration) ? time.duration : 0
  const progress = duration ? Math.min(1, time.current / duration) : 0

  return (
    <div ref={frameRef} className={`pv pv--${variant}${playing ? ' is-playing' : ''}`}>
      <video
        ref={videoRef}
        className="pv-video"
        src={src}
        poster={poster || undefined}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={`${name} video`}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onVolumeChange={() => setMuted(videoRef.current.muted)}
        onTimeUpdate={feature ? syncTime : undefined}
        onLoadedMetadata={feature ? syncTime : undefined}
        onDurationChange={feature ? syncTime : undefined}
      />
      <div className="pv-controls" onClick={keepInside} onKeyDown={keepInside} onPointerDown={keepInside}>
        <button
          type="button"
          className="pv-btn"
          onClick={togglePlay}
          aria-label={playing ? `Pause the ${name} video` : `Play the ${name} video`}
          data-cursor={playing ? 'Pause' : 'Play'}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>

        {feature && (
          <>
            <span className="pv-time" aria-hidden="true">{formatTime(time.current)}</span>
            <input
              className="pv-seek"
              type="range"
              min="0"
              max={duration}
              step="0.1"
              value={Math.min(time.current, duration)}
              style={{ '--pv-progress': `${progress * 100}%` }}
              onChange={(event) => { videoRef.current.currentTime = Number(event.target.value); syncTime() }}
              onKeyDown={(event) => {
                // Arrow keys jump 5 seconds; Home and End go to the start and the end.
                const jumps = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }
                const video = videoRef.current
                if (event.key in jumps) video.currentTime = Math.min(duration, Math.max(0, video.currentTime + jumps[event.key]))
                else if (event.key === 'Home') video.currentTime = 0
                else if (event.key === 'End') video.currentTime = Math.max(0, duration - 0.1)
                else return
                event.preventDefault()
                syncTime()
              }}
              aria-label={`Seek in the ${name} video`}
              aria-valuetext={`${formatTime(time.current)} of ${formatTime(duration)}`}
              disabled={!duration}
            />
            <span className="pv-time" aria-hidden="true">{duration ? formatTime(duration) : '--:--'}</span>
          </>
        )}

        <button
          type="button"
          className={`pv-btn${muted ? '' : ' is-on'}`}
          onClick={toggleSound}
          aria-label={muted ? `Turn on the ${name} video sound` : `Mute the ${name} video`}
          aria-pressed={!muted}
          data-cursor={muted ? 'Sound on' : 'Mute'}
        >
          {muted ? <SoundOffIcon /> : <SoundOnIcon />}
        </button>

        {feature && (
          <button type="button" className="pv-btn" onClick={toggleFullscreen} aria-label={`Show the ${name} video fullscreen`} data-cursor="Fullscreen">
            <FullscreenIcon />
          </button>
        )}
      </div>
    </div>
  )
}
