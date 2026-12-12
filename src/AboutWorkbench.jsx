import { useEffect, useRef, useState } from 'react'
import { clamp, lerp, motion, onFrame } from './motion/engine'
import './about-workbench.css'

// Scroll position (0–1) at which each layer drops onto the stack, and where the finished screen turns to face you.
const STARTS = [0, 0.2, 0.42, 0.62]
const FINALE = [0.8, 0.95]
const ease = (t) => t * t * (3 - 2 * t)
const span = (p, from, to) => ease(clamp((p - from) / (to - from), 0, 1))

function Blueprint() {
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M8 8h22v6H8zM104 8h14v6h-14zM122 8h14v6h-14zM140 8h12v6h-12zM8 24h74v12H8zM8 40h58v12H8zM8 58h30v9H8zM92 24h60v43H92zM92 24l60 43M152 24L92 67M8 76h44v16H8zM58 76h44v16H58zM108 76h44v16h-44z" />
    </svg>
  )
}

const CODE = [
  ['const ', 'build', ' = async (idea) => {'],
  ['  const ', 'plan', ' = await listen(people)'],
  ['  const ', 'screen', ' = design(idea, plan)'],
  ['  return ', 'ship', '(screen)'],
  ['}', '', ''],
]

function Code() {
  return (
    <div className="bench-code">
      <p><b>TypeScript</b><span>JavaScript</span><span>Dart</span><span>Python</span></p>
      <pre>{CODE.map(([a, b, c], i) => <code key={i}><i>{i + 1}</i>{a}<b>{b}</b>{c}{'\n'}</code>)}</pre>
    </div>
  )
}

function Motion() {
  return (
    <div className="bench-motion">
      <svg viewBox="0 0 160 100" aria-hidden="true"><path d="M14 84C66 84 60 16 146 16" /><path d="M14 84H60M146 16h-46" className="is-handle" /></svg>
      <i /><i /><i /><i />
    </div>
  )
}

// The finished screen fills in the blueprint's own boxes, so the plan you saw first is the page you end on.
function Finished() {
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
      <text x="8" y="14" className="is-type" fontSize="7">Your site</text>
      <text x="152" y="13" textAnchor="end" fontSize="3.2" xmlSpace="preserve">Work   About   Contact</text>
      <text x="7.4" y="35.5" className="is-type" fontSize="16.5">Hello,</text>
      <text x="7.4" y="53" className="is-type" fontSize="16.5">world.</text>
      <path d="M8 59h30v9H8z" className="is-red" />
      <text x="23" y="64.7" textAnchor="middle" fontSize="3.4">Say hello</text>

      <path d="M92 24h60v43H92z" className="is-red" />
      <path d="M97 34h37v25H97z" className="is-ink" />
      <path d="M99 36h33v21H99z" className="is-paper" />
      <path d="M102 40h15v3h-15zM102 45h10v3h-10z" className="is-ink" />
      <path d="M102 51h8v3h-8z" className="is-red" />
      <rect x="125" y="29" width="20" height="38" rx="2.6" className="is-ink" />
      <path d="M126.6 32h16.800v35h-16.800z" className="is-paper" />
      <path d="M129 35h12v10h-12z" className="is-red" />
      <path d="M129 48h12v2.600h-12zM129 52.400h8v2.600h-8zM129 59h12v5h-12z" className="is-ink" />

      <path d="M8 76h44v16H8z" className="is-ink" />
      <path d="M58 76h44v16H58z" className="is-red" />
      <path d="M108 76h44v16h-44z" className="is-ink" />
      <g className="is-type" fontSize="6.4">
        <text x="12" y="86.8" className="is-light">Web</text>
        <text x="62" y="86.8">Creative</text>
        <text x="112" y="86.8" className="is-light">Mobile</text>
      </g>
      <path d="M37 80h11v8H37zM37 82.600h11" className="is-line is-light" />
      <path d="M90 87.5c5 0 3.5-7 8.5-7" className="is-line" />
      <path d="M142 79.500h5.500v9H142z" className="is-line is-light" />
    </svg>
  )
}

export default function AboutWorkbench({ onNavigate }) {
  const sectionRef = useRef(null)
  const stackRef = useRef(null)
  const [step, setStep] = useState(0)

  const steps = [
    ['Lay it out', 'Every screen starts as plain boxes. What do you need first, and what can wait?'],
    ['Write it', 'TypeScript and JavaScript for the web, Dart for mobile, Python when the job calls for it.'],
    ['Make it move', 'Motion and depth that show what you can press and what just changed.'],
    ['Ship it', 'Then it goes live, on phones and on big screens, and people start using it.'],
  ]

  useEffect(() => {
    const section = sectionRef.current
    const stack = stackRef.current
    const layers = [...stack.children]
    if (motion.reduced) { setStep(3); return }
    let visible = false, shown = -1, current = -1
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    observer.observe(section)

    const stop = onFrame(() => {
      if (!visible) return
      const box = section.getBoundingClientRect()
      const target = clamp(-box.top / Math.max(1, box.height - window.innerHeight), 0, 1)
      const p = shown < 0 ? target : lerp(shown, target, 0.14)
      if (Math.abs(p - shown) < 0.0002) return
      shown = p

      const flat = span(p, ...FINALE)
      // The open stack grows upward, so it sinks by half its height to stay centred.
      const grown = STARTS.slice(1).reduce((sum, start) => sum + span(p, start, start + 0.13), 0)
      stack.style.transform = `translateY(${(grown * 2.3 * (1 - flat)).toFixed(2)}em) rotateX(${lerp(57, 0, flat).toFixed(2)}deg) rotateZ(${lerp(-38 + p * 16, 0, flat).toFixed(2)}deg) scale(${lerp(0.86, 1, flat).toFixed(3)})`
      layers.forEach((layer, i) => {
        const landed = i === 0 ? 1 : span(p, STARTS[i], STARTS[i] + 0.13)
        const covered = i < 3 ? span(p, STARTS[i + 1], STARTS[i + 1] + 0.13) : 0
        // Layers hover a hand's width apart, then press together into one finished screen.
        const height = i * 5.2 * (1 - flat) + (1 - landed) * 17
        layer.style.transform = `translate3d(0, 0, ${height.toFixed(2)}em)`
        layer.style.opacity = (landed * (1 - covered * 0.08) * (i < 3 ? 1 - flat : 1)).toFixed(3)
      })

      const next = STARTS.findLastIndex((start) => p >= start + (start ? 0.04 : 0))
      if (next !== current) { current = next; setStep(next) }
    })
    return () => { stop(); observer.disconnect() }
  }, [])

  const goTo = (i) => {
    const section = sectionRef.current
    const travel = section.offsetHeight - window.innerHeight
    const at = [0.04, 0.36, 0.58, 1][i]
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + travel * at, behavior: motion.reduced ? 'auto' : 'smooth' })
  }

  return (
    <section className="bench" id="what-i-do" ref={sectionRef} aria-labelledby="bench-title">
      <div className="bench-stage">
        <div className="bench-copy">
          <h2 id="bench-title" className="about-section-title">What I do{' '}<br /><span className="about-accent">all day.</span></h2>
          <ol className="bench-steps">
            {steps.map(([title, text], i) => (
              <li key={title} className={step === i ? 'is-active' : ''}>
                <button type="button" onClick={() => goTo(i)} aria-current={step === i ? 'step' : undefined}>{title}</button>
                <div><p>{text}</p></div>
              </li>
            ))}
          </ol>
          <button type="button" className="about-action about-action--quiet bench-link" onClick={() => onNavigate?.('projects')}>
            View projects <span aria-hidden="true">↗</span>
          </button>
        </div>
        <div className="bench-scene" aria-hidden="true">
          <div className="bench-stack" ref={stackRef}>
            <div className="bench-layer is-plan"><Blueprint /></div>
            <div className="bench-layer is-code"><Code /></div>
            <div className="bench-layer is-motion"><Motion /></div>
            <div className="bench-layer is-done"><Finished /></div>
          </div>
        </div>
      </div>
    </section>
  )
}
