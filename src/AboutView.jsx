import { useEffect, useRef, useState } from 'react'
import AboutWorkbench from './AboutWorkbench'
import LazyImage from './LazyImage'
import { ScrubText, SplitText } from './motion/SplitText'
import { motion } from './motion/engine'
import { useDepth } from './motion/useDepth'
import { VelocityMarquee } from './motion/HomeReel'
import { useProjects } from './lib/projectStore'
import './about-view.css'

const WORD_SETS = [
  ['Keen', 'Meticulous', 'Creative'],
  ['Kayeen', 'Melecio', 'Campaña'],
]

function useRotatingHeadline() {
  const [setIndex, setSetIndex] = useState(0)
  const [displayedWords, setDisplayedWords] = useState(WORD_SETS[0])
  const [phase, setPhase] = useState('HOLD') // 'HOLD' | 'DELETING' | 'TYPING'

  useEffect(() => {
    let timer

    if (phase === 'HOLD') {
      timer = setTimeout(() => {
        setPhase('DELETING')
      }, 10000)
    } else if (phase === 'DELETING') {
      const anyHasLength = displayedWords.some((w) => w.length > 0)
      if (!anyHasLength) {
        setSetIndex((curr) => (curr + 1) % WORD_SETS.length)
        setPhase('TYPING')
      } else {
        timer = setTimeout(() => {
          setDisplayedWords((prev) => prev.map((w) => (w.length > 0 ? w.slice(0, -1) : '')))
        }, 45)
      }
    } else if (phase === 'TYPING') {
      const targetWords = WORD_SETS[setIndex]
      const allDone = displayedWords.every((w, i) => w === targetWords[i])

      if (allDone) {
        setPhase('HOLD')
      } else {
        timer = setTimeout(() => {
          setDisplayedWords((prev) =>
            prev.map((w, i) => {
              const target = targetWords[i]
              if (w.length < target.length) {
                return target.slice(0, w.length + 1)
              }
              return w
            })
          )
        }, 75)
      }
    }

    return () => clearTimeout(timer)
  }, [phase, displayedWords, setIndex])

  return displayedWords
}

// Typed in its own component so each keystroke doesn't re-render the page below it.
function Headline() {
  const words = useRotatingHeadline()
  return (
    <h1 id="about-title" className="about-headline" aria-label="Keen, Meticulous, Creative. Kayeen Melecio Campaña.">
      <span aria-hidden="true">{words[0] || '\u00A0'}</span>
      <span aria-hidden="true">{words[1] || '\u00A0'}</span>
      <span className="about-accent" aria-hidden="true">{words[2] || '\u00A0'}</span>
    </h1>
  )
}

// The three screens standing behind Kayeen. Odyssey uses the picture that shows the app on a phone.
const DESK_SCREENS = [
  { id: 'ge-cloud' },
  { id: 'odyssey', picture: 'every-trip-deserves-a-story', phone: true },
  { id: 'jld-marketing' },
]

const deskScreens = (projects) => DESK_SCREENS.flatMap(({ id, picture, phone }) => {
  const project = projects.find((item) => item.id === id)
  if (!project) return []
  const match = picture && project.images?.find((image) => image.src.includes(picture))
  return [{ id, src: match ? match.src : project.cover, phone: Boolean(phone && match) }]
})

const scrollToWork = () => document.getElementById('what-i-do')
  ?.scrollIntoView({ behavior: motion.reduced ? 'auto' : 'smooth', block: 'start' })

export default function AboutView({ onNavigate }) {
  const screens = deskScreens(useProjects())
  const coverRef = useRef(null)
  const deskRef = useRef(null)
  const nextRef = useRef(null)
  useDepth(coverRef)
  useDepth(deskRef)
  useDepth(nextRef)

  return (
    <article className="about-view" aria-label="About Kayeen M. Campaña">
      <div className="about-container">
        <section className="about-cover" aria-labelledby="about-title" ref={coverRef}>
          <div className="about-hero-grid">
            <figure className="about-portrait">
              <LazyImage
                src="/About%20Me%20Images/Kayeen%201.jpg"
                alt="Kayeen M. Campaña in a black jacket and tie, looking toward the right"
                width="1080"
                height="1080"
                aspectRatio="1 / 1"
                fetchPriority="high"
                loading="eager"
              />
            </figure>
            <div className="about-hero-copy">
              <Headline />
              <p className="about-role">
                B.S. Computer Science student<br />
                Web, creative & mobile development
              </p>
              <button type="button" className="about-action about-jump" data-magnetic="0.2" onClick={scrollToWork}>
                See what I do <span aria-hidden="true">↓</span>
              </button>
            </div>
          </div>

          <div className="about-cover-caption" data-reveal="fade">
            <span>Kayeen M. Campaña</span>
            <span>Getafe, Bohol <span aria-hidden="true">→</span> Davao <span className="about-caption-separator">/</span> Age 21</span>
          </div>
        </section>

        <AboutWorkbench onNavigate={onNavigate} />

        <section className="about-foundation about-section" aria-labelledby="about-foundation-title">
          <figure className="desk" ref={deskRef}>
            <div className="desk-box">
              <span className="desk-wall" aria-hidden="true" />
              {screens.map(({ id, src, phone }, i) => (
                <img key={id} className={`desk-screen is-${i}${phone ? ' is-phone' : ''}`} src={src} alt="" loading="lazy" decoding="async" />
              ))}
              <img className="desk-person" src="/About%20Me%20Images/kayeen-at-work.webp" width="779" height="913" loading="lazy" decoding="async"
                alt="Kayeen in a white shirt and lanyard, chin on hand and the other hand on a mouse, studying a screen" />
              <span className="desk-edge" aria-hidden="true" />
            </div>
          </figure>
          <div className="about-foundation-copy">
            <header data-reveal="up">
              <h2 id="about-foundation-title" className="about-section-title"><SplitText text="The person" reveal={false} /><br /><SplitText text="behind the pixels." reveal={false} delay={120} /></h2>
            </header>
            <div className="about-prose" data-reveal="up" style={{ '--reveal-delay': '150ms' }}>
              <p className="about-lead">
                I am Kayeen M. Campaña, a 21-year-old Computer Science student from Davao City,
                originally from Getafe, Bohol. I build for the web and for mobile, with a strong foundation in front-end development.
              </p>
              <p>
                Currently pursuing a Bachelor of Science in Computer Science, I channel my academic
                training into crafting clean, responsive, and user-focused interfaces for the web and mobile.
                I work in TypeScript, JavaScript, Dart and Python — turning ideas into intuitive digital experiences.
              </p>
              <p>
                Stepping back from the screen is just as vital as the time spent coding. Rest, curiosity,
                and sensory balance keep the creative instinct sharp and ready for the next challenge.
              </p>
            </div>
          </div>
        </section>

        <section className="about-philosophy about-section" aria-labelledby="about-philosophy-title">
          <span className="about-quote-mark" data-parallax="0.25" aria-hidden="true"><span>“</span></span>
          <h2 id="about-philosophy-title" className="about-label">Core philosophy</h2>
          <ScrubText
            as="blockquote"
            text="Success is not about doing everything perfectly, but about consistently doing what's best."
            accent={[9, 10, 11, 12]}
          />
        </section>

        <section className="about-marquee" aria-hidden="true">
          <VelocityMarquee items={['Let’s collaborate', 'Design', 'Code', 'Story']} />
        </section>

        <section className="about-next" aria-labelledby="about-next-title" ref={nextRef}>
          <div className="about-next-copy">
            <h2 id="about-next-title" className="about-section-title">Your turn.<br />Let’s build something.</h2>
            {onNavigate && (
              <div className="about-actions">
                <button type="button" className="about-action" data-magnetic="0.2" onClick={() => onNavigate('contact')}>
                  Get in touch <span aria-hidden="true">↗</span>
                </button>
                <button type="button" className="about-action about-action--quiet" data-magnetic="0.2" onClick={() => onNavigate('projects')}>
                  View projects <span aria-hidden="true">↗</span>
                </button>
              </div>
            )}
          </div>
          <div className="about-next-person" data-reveal="rise">
            <img src="/About%20Me%20Images/kayeen-peace.webp" width="960" height="873" loading="lazy" decoding="async"
              alt="Kayeen smiling behind a ThinkPad, holding an iced coffee and making a peace sign" />
          </div>
        </section>
      </div>
    </article>
  )
}
