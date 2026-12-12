import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clamp, lerp, motion, onFrame } from './motion/engine'
import { TILES_PER_SIDE, TILE_COUNT, cellOf, pickRoll, sideOf, stepsBetween, wrapTile } from './boardGame'
import { playDiceSound, playHopSound } from './soundEffects'
import './about-board.css'

// Line drawings printed on the pop-up cards. Same stroke style as the phone dock icons.
const ICONS = {
  writing: <path d="M4 20l1.2-4.8L16.4 4a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8 4 20zM14.5 6l3.5 3.5M12.5 20H20" />,
  gaming: <path d="M7.5 7h9a5 5 0 0 1 4.9 6l-.7 3.4a2.4 2.4 0 0 1-4.2 1L14.7 15H9.3l-1.8 2.4a2.4 2.4 0 0 1-4.2-1L2.6 13a5 5 0 0 1 4.9-6zM8 9.5v3.6M6.2 11.3h3.6M14.6 11.3h3.4" />,
  eating: <path d="M3 11.5h18a9 9 0 0 1-5.6 8.3V21H8.6v-1.2A9 9 0 0 1 3 11.5zM13 11.3L19.5 3M10.2 11.3L15 3.4M6 8.6c0-1.4 1-1.6 1-3" />,
  boardgames: <path d="M12 3a3 3 0 0 1 2.7 4.3c2.8.5 6.3 2 6.3 3.7 0 1.6-2.4 1.8-4.3 1.8l3.1 8.2h-6.2L12 17.6 10.4 21H4.2l3.1-8.2C5.4 12.8 3 12.6 3 11c0-1.700 3.500-3.200 6.300-3.700A3 3 0 0 1 12 3z" />,
  web: <path d="M3 5h18v14H3zM3 9h18M6 13h6M6 16h4M15 13h3v3h-3z" />,
  creative: <path d="M12 3l9 4.800-9 4.800-9-4.800zM3 12.200L12 17l9-4.800M3 16.600l9 4.800 9-4.800" />,
  mobile: <path d="M7 2.500h10v19H7zM7 6h10M7 18h10M10 10h4M10 13h4" />,
  toolkit: <path d="M8.500 4C6 4 7 8 6.500 9.700 6.200 11 4.500 12 4.500 12s1.700 1 2 2.300C7 16 6 20 8.500 20M15.500 4c2.500 0 1.500 4 2 5.700.3 1.300 2 2.300 2 2.300s-1.700 1-2 2.300c-.5 1.700.5 5.700-2 5.700" />,
  projects: <path d="M3 6h7l2 2.500h9V19H3z" />,
  start: <path d="M6 21V3M6 4h12l-3 4 3 4H6" />,
}

const FIXED = {
  0: { key: 'start', kind: 'start', label: 'Start', band: 'Start here', title: 'Kayeen M. Campaña', text: '21 years old, from Getafe, Bohol, living in Davao City. I study Computer Science and build for the web and for mobile.' },
  1: { key: 'web', kind: 'work', label: 'Web', band: 'What I do', title: 'Web developer', text: 'Front-end is my foundation: clean, responsive interfaces in TypeScript and JavaScript that stay easy to use on any screen.' },
  2: { key: 'writing', kind: 'love', label: 'Writing', band: 'What I love', title: 'Writing', text: 'Structuring thoughts, organizing internal narratives, and practicing clear communication.' },
  4: { key: 'gaming', kind: 'love', label: 'Gaming', band: 'What I love', title: 'Gaming', text: 'Immersive world-building, reflex training, and unraveling complex game mechanics.' },
  5: { key: 'creative', kind: 'work', label: 'Creative', band: 'What I do', title: 'Creative developer', text: 'Motion, depth and sound that turn a page into something you play with, not only scroll through. You are standing on an example.' },
  6: { key: 'toolkit', kind: 'work', label: 'Toolkit', band: 'What I do', title: 'My toolkit', text: 'TypeScript, JavaScript, Dart and Python. I pick the one that fits the job, then keep the code easy to read.' },
  7: { key: 'eating', kind: 'love', label: 'Eating', band: 'What I love', title: 'Eating', text: 'Savoring local gastronomy, comforting rituals, and discovering new flavors with friends.' },
  8: { key: 'mobile', kind: 'work', label: 'Mobile', band: 'What I do', title: 'Mobile developer', text: 'Apps made for one hand and a busy day, built with Dart.' },
  10: { key: 'boardgames', kind: 'love', label: 'Board games', band: 'What I love', title: 'Board games', text: 'Exploring strategy, solving challenges, and sharing a little friendly competition around the table.' },
}
const PROJECT_TILES = [3, 9, 11]

const firstSentence = (text = '') => text.match(/^.*?[.!?](?=\s|$)/s)?.[0] || text

function buildTiles(projects) {
  return Array.from({ length: TILE_COUNT }, (_, i) => {
    if (FIXED[i]) return FIXED[i]
    const project = projects[PROJECT_TILES.indexOf(i)]
    if (!project) return { key: `projects-${i}`, icon: 'projects', kind: 'project', label: 'Projects', band: 'Something I built', title: 'My projects', text: 'Everything I have built so far is on the projects page.', page: 'projects' }
    return { key: project.id, kind: 'project', label: project.tab || project.name, band: 'Something I built', title: project.name, text: firstSentence(project.description), cover: project.cover, project }
  })
}

// Turns that bring each number to the top of the cube, right way up.
const DIE_FACES = { 1: [0, 0, 0], 2: [0, 90, 0], 3: [90, 0, -90], 4: [-90, 0, 90], 5: [180, -90, 0], 6: [0, 180, 0] }
const dieTransform = ([z, x, y]) => `rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`
const DIE_MS = 1150

const SIDES = [0, 1, 2, 3]
const BoxSides = ({ className }) => SIDES.map((n) => <i className={`${className} is-${n}`} key={n} aria-hidden="true" />)

const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>

export default function AboutBoard({ projects, onNavigate, onOpenProject }) {
  const tiles = useMemo(() => buildTiles(projects), [projects])
  const [here, setHere] = useState(0)
  const [visited, setVisited] = useState(() => new Set([0]))
  const [phase, setPhase] = useState('idle') // 'idle' | 'rolling' | 'walking'
  const [rolled, setRolled] = useState(null)
  const [entered, setEntered] = useState(false)

  const sceneRef = useRef(null)
  const boardRef = useRef(null)
  const pawnRef = useRef(null)
  const shadowRef = useRef(null)
  const dieRef = useRef(null)
  const dieLiftRef = useRef(null)
  const dieYawRef = useRef(null)
  const cardRef = useRef(null)
  const busy = phase !== 'idle'
  const finished = visited.size === TILE_COUNT

  // Everything that moves per frame lives here, outside React.
  const sim = useRef({ at: 0, left: 0, dir: 1, hop: null, total: 0, spin: 24, drag: 0, lean: 0, tilt: 0, timer: 0, dirty: true, die: [0, 0, 0] })

  const land = useCallback((total) => {
    const tile = wrapTile(total)
    setHere(tile)
    setVisited((seen) => (seen.has(tile) ? seen : new Set(seen).add(tile)))
    setPhase('idle')
  }, [])

  const walk = useCallback((steps) => {
    const s = sim.current
    if (!steps) { setPhase('idle'); return }
    if (motion.reduced) {
      s.at += steps
      s.dirty = true
      land(s.at)
      return
    }
    setPhase('walking')
    s.left = Math.abs(steps)
    s.dir = Math.sign(steps)
    s.total = 0
    s.hop = { from: s.at, start: performance.now(), ms: clamp(1500 / s.left, 230, 330) }
  }, [land])

  const throwDie = (value) => {
    const s = sim.current
    const from = s.die
    const base = DIE_FACES[value]
    s.die = base
    if (motion.reduced) { dieRef.current.style.transform = dieTransform(base); return }
    const to = [base[0] + 360, base[1] + 720, base[2] + 360]
    dieRef.current.animate(
      [{ transform: dieTransform(from) }, { transform: dieTransform(to) }],
      { duration: DIE_MS, easing: 'cubic-bezier(.22, .7, .3, 1)' },
    )
    dieRef.current.style.transform = dieTransform(base)
    dieLiftRef.current.animate([
      { transform: 'translateZ(0)', easing: 'cubic-bezier(.2, .7, .4, 1)' },
      { transform: 'translateZ(calc(var(--pitch) * 1.5))', offset: 0.32, easing: 'cubic-bezier(.6, 0, .9, .5)' },
      { transform: 'translateZ(0)', offset: 0.62, easing: 'cubic-bezier(.2, .7, .4, 1)' },
      { transform: 'translateZ(calc(var(--pitch) * .34))', offset: 0.76, easing: 'cubic-bezier(.6, 0, .9, .5)' },
      { transform: 'translateZ(0)', offset: 0.9 },
      { transform: 'translateZ(0)' },
    ], { duration: DIE_MS })
  }

  // On a phone the answer card sits under the board: slide up once so both stay on screen.
  const keepInView = () => {
    if (window.innerWidth > 760) return
    if (cardRef.current.getBoundingClientRect().bottom <= window.innerHeight - 80) return
    window.scrollBy({ top: sceneRef.current.getBoundingClientRect().top - 50, behavior: motion.reduced ? 'auto' : 'smooth' })
  }

  const roll = () => {
    if (busy) return
    keepInView()
    if (finished) {
      setVisited(new Set([0]))
      setRolled(null)
      walk(stepsBetween(here, 0))
      return
    }
    const value = pickRoll(here, visited)
    setRolled(value)
    setPhase('rolling')
    throwDie(value)
    playDiceSound()
    window.clearTimeout(sim.current.timer)
    sim.current.timer = window.setTimeout(() => walk(value), motion.reduced ? 0 : DIE_MS + 120)
  }

  const goTo = (index) => {
    if (busy || index === here) return
    keepInView()
    setRolled(null)
    walk(stepsBetween(here, index))
  }

  useEffect(() => () => window.clearTimeout(sim.current.timer), [])

  // Tiles drop into place the first time the table scrolls into view.
  useEffect(() => {
    if (motion.reduced) { setEntered(true); return }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setEntered(true)
      observer.disconnect()
    }, { threshold: 0.25 })
    observer.observe(sceneRef.current)
    return () => observer.disconnect()
  }, [])

  // Camera, pawn and shadow.
  useEffect(() => {
    const s = sim.current
    const scene = sceneRef.current
    let visible = false
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; s.dirty = true })
    observer.observe(scene)

    const stop = onFrame((now) => {
      if (!visible && !s.hop) return
      let at = s.at, lift = 0, tip = 0
      if (s.hop) {
        const p = clamp((now - s.hop.start) / s.hop.ms, 0, 1)
        const eased = p * p * (3 - 2 * p)
        at = s.hop.from + s.dir * eased
        lift = Math.sin(Math.PI * p)
        tip = Math.sin(Math.PI * 2 * p) * 7 * s.dir
        if (p === 1) {
          s.at = at = s.hop.from + s.dir
          s.left -= 1
          s.total += 1
          playHopSound(s.total)
          s.hop = s.left > 0 ? { from: s.at, start: now, ms: s.hop.ms } : null
          if (!s.hop) land(s.at)
        }
        s.drag = lerp(s.drag, 0, 0.06)
        s.dirty = true
      }

      // The board turns so the side being walked is always the one nearest the visitor.
      const narrow = scene.clientWidth < 560
      const rest = narrow ? -9 : -17
      const target = rest + Math.floor((at + 0.001) / TILES_PER_SIDE) * 90 + s.drag
      let lean = 0, tilt = 0
      if (motion.finePointer && motion.pointerActive && !motion.reduced) {
        const box = scene.getBoundingClientRect()
        lean = clamp((motion.pointerX - box.left) / box.width - 0.5, -0.7, 0.7) * 12
        tilt = clamp((motion.pointerY - box.top) / box.height - 0.5, -0.7, 0.7) * -8
      }
      const spin = motion.reduced ? target : lerp(s.spin, target + lean, 0.085)
      const nextTilt = lerp(s.tilt, tilt, 0.085)
      if (!s.dirty && Math.abs(spin - s.spin) < 0.01 && Math.abs(nextTilt - s.tilt) < 0.01) return
      s.spin = spin
      s.tilt = nextTilt
      s.dirty = false

      boardRef.current.style.transform = `rotateX(${((narrow ? 50 : 54) + nextTilt).toFixed(2)}deg) rotateZ(${spin.toFixed(2)}deg)`
      dieYawRef.current.style.transform = `rotateZ(${(26 - spin).toFixed(2)}deg)`

      // Between two tiles the pawn travels in a straight line across their centres.
      const a = Math.floor(at), mix = at - a
      const [c1, c2] = [cellOf(a), cellOf(a + 1)]
      const x = lerp(c1.col, c2.col, mix) + 0.5, y = lerp(c1.row, c2.row, mix) + 0.5
      const place = `calc(var(--pitch) * ${x.toFixed(3)}), calc(var(--pitch) * ${y.toFixed(3)})`
      pawnRef.current.style.transform = `translate3d(${place}, calc(var(--rise) + var(--pitch) * ${(lift * 0.62).toFixed(3)})) rotateZ(${(-spin).toFixed(2)}deg) translate3d(calc(var(--pitch) * .2), calc(var(--pitch) * .16), 0) rotateX(-82deg) rotateZ(${tip.toFixed(2)}deg)`
      shadowRef.current.style.transform = `translate3d(${place}, calc(var(--rise) + 1px)) rotateZ(${(-spin).toFixed(2)}deg) translate3d(calc(var(--pitch) * .2), calc(var(--pitch) * .16), 0) scale(${(1 - lift * 0.4).toFixed(2)})`
    })
    return () => { stop(); observer.disconnect() }
  }, [land])

  // Drag sideways to turn the table. A drag never counts as a click on a tile.
  const dragState = useRef(null)
  const onPointerDown = (event) => {
    if (event.button) return
    dragState.current = { x: event.clientX, drag: sim.current.drag, moved: false }
  }
  const onPointerMove = (event) => {
    const d = dragState.current
    if (!d) return
    const dx = event.clientX - d.x
    if (!d.moved && Math.abs(dx) < 7) return
    if (!d.moved) {
      d.moved = true
      sceneRef.current.setPointerCapture(event.pointerId)
      sceneRef.current.classList.add('is-dragging')
    }
    sim.current.drag = d.drag - dx * 0.35
    sim.current.dirty = true
  }
  const endDrag = () => {
    sceneRef.current.classList.remove('is-dragging')
    if (dragState.current?.moved) window.setTimeout(() => { dragState.current = null })
    else dragState.current = null
  }
  const swallowDragClick = (event) => {
    if (!dragState.current?.moved) return
    event.stopPropagation()
    event.preventDefault()
  }

  const tile = tiles[here]
  const rollLabel = phase === 'rolling' ? 'Rolling…'
    : phase === 'walking' ? (rolled ? `Rolled a ${rolled}` : 'On my way')
      : finished ? 'Play again' : 'Roll the dice'

  return (
    <section className="board-section about-section" id="about-board" aria-labelledby="board-title">
      <header className="board-head">
        <h2 id="board-title" className="about-section-title" data-reveal="up">Roll the dice.<br /><span className="about-accent">Get to know me.</span></h2>
        <p className="board-intro" data-reveal="up" style={{ '--reveal-delay': '120ms' }}>
          Red tiles are what I love, plain ones are what I do at work, the rest are things I built. Roll, pick a tile, or drag to turn the board.
        </p>
      </header>

      <div className="board-layout">
        <div
          className={`board-scene${entered ? ' is-in' : ''}${finished && !busy ? ' is-finished' : ''}`}
          ref={sceneRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={swallowDragClick}
        >
          <div className="board-3d" ref={boardRef}>
            <i className="board-floor" aria-hidden="true" />
            <div className="board-slab" aria-hidden="true">
              <BoxSides className="slab-side" />
              <div className="slab-top"><span>Kayeen,<br />the game</span></div>
            </div>

            <ol className="board-tiles" aria-label="Board tiles">
              {tiles.map((item, i) => {
                const { col, row } = cellOf(i)
                return (
                  <li
                    key={item.key}
                    className={`tile is-${item.kind}${visited.has(i) ? ' is-seen' : ''}${here === i ? ' is-here' : ''}`}
                    style={{ '--col': col, '--row': row, '--turn': `${sideOf(i) * -90}deg`, '--n': i }}
                  >
                    <BoxSides className="tile-side" />
                    <button type="button" className="tile-top" onClick={() => goTo(i)} aria-current={here === i ? 'step' : undefined}
                      aria-label={`${item.title}. ${item.band}.${visited.has(i) ? ' Visited.' : ''}`}>
                      <span>{item.label}</span>
                    </button>
                    <span className="tile-card" aria-hidden="true">
                      {item.cover ? <img src={item.cover} alt="" loading="lazy" decoding="async" draggable="false" /> : <Icon name={item.icon || item.key} />}
                    </span>
                  </li>
                )
              })}
            </ol>

            <div className="die" aria-hidden="true" data-cursor={busy ? undefined : finished ? 'Again' : 'Roll'} onClick={roll}>
              <i className="die-shadow" />
              <div className="die-lift" ref={dieLiftRef}>
                <div className="die-yaw" ref={dieYawRef}>
                  <div className="die-cube" ref={dieRef}>
                    {[1, 2, 3, 4, 5, 6].map((n) => <span className={`die-face is-${n}`} key={n}>{n}</span>)}
                  </div>
                </div>
              </div>
            </div>

            <i className="pawn-shadow" ref={shadowRef} aria-hidden="true" />
            <div className="pawn" ref={pawnRef} aria-hidden="true">
              <img className="pawn-edge" src="/About%20Me%20Images/kayeen-standee.webp" alt="" draggable="false" />
              <img src="/About%20Me%20Images/kayeen-standee.webp" alt="" width="327" height="652" draggable="false" />
            </div>
          </div>
        </div>

        <div className="board-controls">
          <button type="button" className="about-action board-roll" data-magnetic="0.15" aria-disabled={busy} onClick={roll}>
            {rollLabel}
          </button>
          <p className="board-progress">
            <span>{finished ? 'All 12 found. Now you know me.' : `${visited.size} of ${TILE_COUNT} found`}</span>
            <span className="board-meter" aria-hidden="true">
              {tiles.map((item, i) => <i key={item.key} className={visited.has(i) ? 'is-on' : ''} />)}
            </span>
          </p>
        </div>

        <div className={`board-card${busy ? ' is-flipped' : ''}`} ref={cardRef}>
          <div className="board-card-inner">
            <div className={`board-card-front is-${tile.kind}`} aria-live="polite" inert={busy}>
              <div className="board-card-art" aria-hidden="true">
                {tile.cover ? <img src={tile.cover} alt="" /> : <Icon name={tile.icon || tile.key} />}
              </div>
              <p className="board-card-band">{tile.band}</p>
              <h3>{tile.title}</h3>
              <p className="board-card-text">{tile.text}</p>
              {tile.project && onOpenProject && (
                <button type="button" className="board-card-link" onClick={() => onOpenProject(tile.project)}>Open {tile.title} <span aria-hidden="true">↗</span></button>
              )}
              {tile.page && onNavigate && (
                <button type="button" className="board-card-link" onClick={() => onNavigate(tile.page)}>See my projects <span aria-hidden="true">↗</span></button>
              )}
              {finished && !tile.project && !tile.page && onNavigate && (
                <button type="button" className="board-card-link" onClick={() => onNavigate('contact')}>Get in touch <span aria-hidden="true">↗</span></button>
              )}
            </div>
            <div className="board-card-back" aria-hidden="true"><span>{rolled ?? 'KC'}</span></div>
          </div>
        </div>
      </div>
    </section>
  )
}
