import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'

/* ── Why Skinorder: from too many to one box ──────────────────
   Editorial frame: label and opening line top left, counter top right, a thin
   circle at the centre with four annotated notes on leader lines, dot nav at the
   left edge, the title bottom left and the current word set large bottom right.
   Inside the circle, one still photograph per step crossfades as the pinned
   section scrolls. */

const STAGES = [
  { word: 'Too many', line: 'Most shelves are full of maybes: a dozen bottles, half of them doing the same job.' },
  { word: 'Five brands', line: "We start with five brands we trust: KraveBeauty, Paula's Choice, BYOMA, Dr.Jart+ and Supergoop!" },
  { word: 'Eight products', line: 'From them, eight products. Real packaging, real prices, nothing doubled up.' },
  { word: 'Four steps', line: 'Arranged in four steps, thin to thick: cleanse, treat, hydrate, protect.' },
  { word: 'One box', line: 'Packed in one box, in the order you use them. Refilled when it runs out.' },
]

/* one still photograph per step, cropped to the circle; they crossfade as you scroll */
const PICS = ['s/tex-serum', 's/hands', 's/tex-cream', 's/d-arm', 's/portrait-2']

export function Formations() {
  const sec = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: sec, offset: ['start start', 'end end'] })
  const [active, setActive] = useState(0)

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const a = Math.min(STAGES.length - 1, Math.max(0, Math.round(v * (STAGES.length - 1))))
    setActive((x) => (x === a ? x : a))
  })

  const goTo = (i: number) => {
    const el = sec.current!
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + (span * i) / (STAGES.length - 1), behavior: reduce ? 'auto' : 'smooth' })
  }

  const NOTES = ['tl', 'tr', 'bl', 'br'] as const

  return (
    <section ref={sec} className="of3 wy" id="about" aria-labelledby="of3-title">
      <div className="of3-pin">
        <span className="wy-ring" aria-hidden />
        <div className="wy-pics" aria-hidden>
          {PICS.map((k, i) => (
            <div key={k} className={'wy-pic' + (i === active ? ' is-on' : '')}>
              <Img k={k} sizes="(max-width: 800px) 70vw, 560px" alt="" loading={i === 0 ? 'eager' : 'lazy'} decoding="async" />
            </div>
          ))}
        </div>

        <header className="wy-head">
          <p className="wy-label">Why Skinorder</p>
          <h2 id="of3-title" className="wy-title">
            From too many to one box
          </h2>
          <p className={'wy-intro' + (active === 0 ? ' is-on' : '')}>{STAGES[0].line}</p>
        </header>

        {/* the other four steps, annotated round the circle; the current one lights up */}
        {STAGES.slice(1).map((s, n) => (
          <div key={s.word} className={`wy-note wy-${NOTES[n]}` + (active === n + 1 ? ' is-on' : active > n + 1 ? ' is-past' : '')}>
            <span className="wy-lead" aria-hidden />
            <b>
              0{n + 2} {s.word}
            </b>
            <p>{s.line}</p>
          </div>
        ))}

        <p className="wy-count" aria-hidden>
          <b>0{active + 1}</b> / 0{STAGES.length}
        </p>

        <nav className="wy-nav" aria-label="Why Skinorder, step by step">
          <ol>
            {STAGES.map((s, i) => (
              <li key={s.word}>
                <button className={i === active ? 'is-on' : ''} onClick={() => goTo(i)} aria-current={i === active ? 'step' : undefined}>
                  <span className="wy-nav-t">{s.word}</span>
                  <span className="wy-nav-d" aria-hidden />
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="wy-word" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={active} initial={{ opacity: 0, y: '0.35em' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '-0.25em' }} transition={{ duration: 0.45, ease: EASE }}>
              {STAGES[active].word}
            </motion.p>
          </AnimatePresence>
          {/* small screens: the notes are hidden, so the current line sits under the word */}
          <p className="wy-line-m">{STAGES[active].line}</p>
        </div>
      </div>
    </section>
  )
}
