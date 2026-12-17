import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useAnimate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, type ConcernId } from '../data/catalog'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'
import { INTRO, useIntroPlaying } from './introState'
import './hero.css'

/* ── Hero: the campaign ───────────────────────────────────
   After Sincère's beauty campaign: the brand's name set huge and pale across the page,
   one portrait in the middle standing in front of it, and small, useful pieces of
   information placed around her. Here she holds the routine's Treat product out on
   her palm, a framed card beside her names it, and the four concerns take turns.
   Three depths (the name, her, the card) answer the pointer and the scroll at
   different rates, so the page reads as layers in space. */

const CYCLE = 5200
// the bottle's turn-in on her palm; the card's product lands on the same beat
const IN = { delay: 0.22, duration: 1 }
const OUT = 0.4
const EASE_OUT: [number, number, number, number] = [0.4, 0, 1, 1]
const src = (k: string) => `${import.meta.env.BASE_URL}img/${k}-400.webp`
const WORD = ['s', 'k', 'i', 'n', 'o', 'r', 'd', 'e', 'r']

// each concern has its own light in the card's window
const TINT: Record<ConcernId, string> = {
  breakouts: '#e9e4ef',
  dullness: '#f7e7cf',
  dryness: '#e1ebf2',
  redness: '#e2ede5',
}

// her hand answers the product's weight: bigger bottles press the palm down further and settle more slowly
const heft = (size: string) => {
  const ml = Math.min(parseFloat(size) || 30, 120)
  return { dip: 0.7 + (ml / 120) * 1.5, settle: 1.5 + (ml / 120) * 0.4 }
}

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

// pointer position over the hero, -1..1 on each axis, eased; still on touch screens and for reduced motion
function usePointer(reduce: boolean | null) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 60, damping: 20, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 60, damping: 20, mass: 0.6 })
  useEffect(() => {
    if (reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const on = (e: PointerEvent) => {
      x.set((e.clientX / innerWidth) * 2 - 1)
      y.set((e.clientY / innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', on, { passive: true })
    return () => window.removeEventListener('pointermove', on)
  }, [reduce, x, y])
  return { x: sx, y: sy }
}
const depth = (v: MotionValue<number>, px: number) => (n: number) => n * px
void depth

export function HeroCard() {
  const { picked, openConsult } = useStore()
  const reduce = useReducedMotion()
  // after the opening sequence, everything but her waits for the hand-over, then comes in
  const intro = useIntroPlaying()
  const [auto, setAuto] = useState(0)
  const [hold, setHold] = useState(false)
  const show: ConcernId = picked ?? CONCERNS[auto].id
  const idx = CONCERNS.findIndex((c) => c.id === show)
  const name = CONCERNS[idx].name
  const routine = buildRoutine(show, 'am')
  const treat = routine.find((s) => s.step.id === 'treat')!.product!
  const brands = [...new Set(routine.filter((s) => s.product).map((s) => brandById(s.product!.brand).name))]
  const pickedName = picked ? CONCERNS.find((c) => c.id === picked)!.name : null

  // no pick yet: her hand shows each concern's answer in turn; the line under the button is the clock
  const next = () => setAuto((n) => (n + 1) % CONCERNS.length)

  // the catch: as the old bottle lifts off the hand rises a touch, then dips as the new one lands
  const [arm, animateArm] = useAnimate<HTMLDivElement>()
  const firstTreat = useRef(true)
  const { dip, settle } = heft(treat.size)
  useEffect(() => {
    if (firstTreat.current) {
      firstTreat.current = false
      return
    }
    if (reduce || !arm.current) return
    animateArm(arm.current, { rotate: [0, 0.5, -dip, 0] }, { duration: settle, times: [0, 0.22, 0.56, 1], ease: ['easeInOut', 'easeInOut', 'easeInOut'] })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treat.id])

  /* depth: the name sits furthest back, she is in the middle, the card is nearest */
  const p = usePointer(reduce)
  const wordX = useTransform(p.x, (n) => n * -16)
  const wordY = useTransform(p.y, (n) => n * -8)
  const herX = useTransform(p.x, (n) => n * 7)
  const cardX = useTransform(p.x, (n) => n * 18)
  const cardY = useTransform(p.y, (n) => n * 12)
  const cardRY = useTransform(p.x, (n) => n * 7)
  const cardRX = useTransform(p.y, (n) => n * -6)

  const sec = useRef<HTMLElement>(null)
  const { scrollYProgress: s } = useScroll({ target: sec, offset: ['start start', 'end start'] })
  const still = reduce ? 0 : 1
  const wordSY = useTransform(s, [0, 1], ['0%', `${-34 * still}%`])
  const wordSpread = useTransform(s, [0, 1], [0, 0.06 * still]) // the letters open out as she comes forward
  const herSY = useTransform(s, [0, 1], ['0%', `${10 * still}%`])
  const herScale = useTransform(s, [0, 1], [1, 1 + 0.05 * still])
  const cardSY = useTransform(s, [0, 1], ['0%', `${-60 * still}%`])
  const infoSY = useTransform(s, [0, 1], ['0%', `${-22 * still}%`])
  const fade = useTransform(s, [0, 0.5], [1, reduce ? 1 : 0])

  const come = (d: number, y = 16) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: intro ? { opacity: 0, y } : { opacity: 1, y: 0 },
          transition: { delay: (INTRO ? 0 : 0.5) + d, duration: 1, ease: EASE },
        }

  const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.4, ease: EASE } }

  return (
    <section ref={sec} className="hz" id="top" aria-labelledby="hx-title" style={{ ['--cycle' as string]: `${CYCLE}ms` }}>
      {/* the name, set huge across the page behind her */}
      <motion.div className="hz-word" aria-hidden style={{ x: wordX, y: wordY }}>
        <motion.div className="hz-word-in" style={{ y: wordSY, ['--spread' as string]: wordSpread }}>
          {WORD.map((ch, i) => (
            <span className={`hz-ch${i === 4 ? ' hz-ch-br' : ''}`} key={i}>
              <motion.span
                initial={reduce ? false : { y: '62%', opacity: 0, filter: 'blur(14px)' }}
                animate={intro ? { y: '62%', opacity: 0, filter: 'blur(14px)' } : { y: '0%', opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: (INTRO ? 0.05 : 0.15) + Math.abs(i - 4) * 0.06, duration: 1.4, ease: EASE }}
              >
                {ch}
              </motion.span>
            </span>
          ))}
        </motion.div>
      </motion.div>

      {/* her, in the middle, in front of the name */}
      <motion.div className="hz-stage" style={{ x: herX }}>
        <motion.div className="hz-her" style={{ y: herSY, scale: herScale }}>
          <motion.div
            className="hx-woman"
            initial={reduce || INTRO ? false : { opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, ease: EASE }}
            onPointerEnter={() => setHold(true)}
            onPointerLeave={() => setHold(false)}
          >
            <div className="hx-body">
              <Img k="f/hero-palm-body" sizes="(max-width: 800px) 120vw, 64vw" alt="A woman holding out an open hand, a skincare product standing on her palm" priority />
            </div>

            {/* her hand, bending at the wrist, with the product riding on her palm */}
            <div className="hx-arm" ref={arm}>
              <div className="hx-arm-idle" style={{ ['--sway' as string]: `${-(0.3 + dip * 0.22).toFixed(2)}deg`, ['--sway-t' as string]: `${(4.2 + dip).toFixed(2)}s` }}>
                <span className="hx-hand">
                  <Img k="f/hero-palm-hand" sizes="(max-width: 800px) 56vw, 30vw" alt="" priority />
                </span>
                <div className="hx-palm">
                  <span className="hx-glow" aria-hidden />
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={treat.id}
                      className="hx-prod"
                      style={{ transformPerspective: 800 }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -48, rotateY: -60, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1, transition: { duration: IN.duration, delay: reduce ? 0 : IN.delay, ease: EASE } }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -24, rotateY: 60, scale: 0.94, transition: { duration: OUT, ease: EASE_OUT } }}
                    >
                      <span className="hx-contact" aria-hidden />
                      <span className="hx-bob">
                        <Img k={treat.img} sizes="220px" alt={`${brandById(treat.brand).name} ${treat.name}`} />
                        <span className="hx-glint" style={{ ['--src' as string]: `url(${src(treat.img)})` }} aria-hidden>
                          <i />
                        </span>
                      </span>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* the framed card: what is on her palm, and for which skin */}
      <motion.div className="hz-card-wrap" style={{ x: cardX, y: cardY }}>
        <motion.div className="hz-card-pos" style={{ y: cardSY, opacity: fade }}>
          <motion.aside
            className="hz-card"
            aria-live="polite"
            style={{ rotateX: cardRX, rotateY: cardRY, transformPerspective: 900 }}
            initial={reduce ? false : { opacity: 0, rotateY: -24, x: 40 }}
            animate={intro ? { opacity: 0, rotateY: -24, x: 40 } : { opacity: 1, rotateY: 0, x: 0 }}
            transition={{ delay: (INTRO ? 0.25 : 0.9), duration: 1.3, ease: EASE }}
            onPointerEnter={() => setHold(true)}
            onPointerLeave={() => setHold(false)}
          >
            <div className="hz-card-win" style={{ background: TINT[show] }}>
              <span className="hz-card-no">
                {String(idx + 1).padStart(2, '0')}
                <i>/</i>
                {String(CONCERNS.length).padStart(2, '0')}
              </span>
              <AnimatePresence initial={false}>
                <motion.div
                  key={treat.id}
                  className="hz-card-prod"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, rotateY: -40 }}
                  animate={{ opacity: 1, y: 0, rotateY: 0, transition: { delay: reduce ? 0 : IN.delay, duration: IN.duration, ease: EASE } }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14, rotateY: 40, transition: { duration: OUT, ease: EASE_OUT } }}
                >
                  <Img k={treat.img} sizes="160px" alt="" />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="hz-card-t">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={treat.id} {...swap}>
                  <span className="hz-card-k">Treat · for {name.toLowerCase()}</span>
                  <span className="hz-card-n">{treat.name}</span>
                  <span className="hz-card-p">
                    <b>{brandById(treat.brand).name}</b>
                    <span>{money(treat.price)}</span>
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.aside>
        </motion.div>
      </motion.div>

      {/* bottom left: the promise and the one action */}
      <motion.div className="hz-lead" style={{ y: infoSY }}>
        <motion.p className="hz-kicker" {...come(0.05)}>
          <span className="hz-dot" aria-hidden />
          Personalised skincare routines
        </motion.p>
        <h1 id="hx-title" className="hz-h1" aria-label="Pick your skin. Get your steps.">
          {[<>Pick your skin.</>, <>Get your <em className="hx-em">steps.</em></>].map((l, i) => (
            <span className="o-line" key={i}>
              <motion.span
                initial={reduce ? false : { y: '105%', opacity: 0, filter: 'blur(10px)' }}
                animate={intro ? { y: '105%', opacity: 0, filter: 'blur(10px)' } : { y: 0, opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: (INTRO ? 0.1 : 0.45) + i * 0.12, duration: 1.1, ease: EASE }}
              >
                {l}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.div className="hz-sub" aria-live="polite" {...come(0.3)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={picked ?? 'none'} {...swap}>
              {picked
                ? `Your ${pickedName!.toLowerCase()} morning, from ${brands.join(', ')}.`
                : "Tell us what's bothering your skin. We'll build your morning and night routine from the brands we trust."}
            </motion.p>
          </AnimatePresence>
        </motion.div>
        <motion.div className="hz-cta" {...come(0.42)}>
          <span className="hx-go-wrap">
            <button className="o-pill o-pill-dark hx-go" onClick={() => openConsult(picked ? { concern: picked } : {})}>
              {pickedName ? `Build my ${pickedName.toLowerCase()} routine` : 'Build my routine'}
              <span className="hx-go-i">
                <Arrow />
              </span>
            </button>
            {!reduce &&
              !intro &&
              (picked ? (
                <i key={`set-${picked}`} className="hx-tick is-set" aria-hidden />
              ) : (
                <i key={`run-${show}`} className="hx-tick" style={{ animationPlayState: hold ? 'paused' : 'running' }} onAnimationEnd={next} aria-hidden />
              ))}
          </span>
        </motion.div>
      </motion.div>

      {/* top right: the concerns, the one on her palm marked */}
      <motion.div className="hz-index" style={{ y: infoSY, opacity: fade }}>
        <motion.div {...come(0.2, 10)}>
          <p className="hz-label">Four concerns, one routine each</p>
          <ol className="hz-list">
            {CONCERNS.map((c, i) => (
              <li key={c.id} className={c.id === show ? 'is-on' : undefined} aria-current={c.id === show ? 'true' : undefined}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                {c.name}
              </li>
            ))}
          </ol>
        </motion.div>
      </motion.div>

      {/* bottom right: a word from the counter */}
      <motion.figure className="hz-note" style={{ y: infoSY, opacity: fade }}>
        <motion.div {...come(0.55, 12)}>
          <span className="hz-note-img">
            <Img k="f/noor" sizes="64px" alt="" />
          </span>
          <blockquote>“Not more products. The right four, in the right order.”</blockquote>
          <figcaption>
            <em>Noor Haddad</em> — esthetician, co-founder (fictional)
          </figcaption>
        </motion.div>
      </motion.figure>

      {/* bottom centre: the five brands, and the way on */}
      <motion.div className="hz-foot" style={{ opacity: fade }}>
        <motion.div {...come(0.7, 8)}>
          <p className="hz-brands">KraveBeauty · BYOMA · Dr.Jart+ · Supergoop! · Paula’s Choice</p>
          <a className="hz-down" href="#routine">
            See the <em>routine</em>
            <span aria-hidden />
          </a>
        </motion.div>
      </motion.div>
    </section>
  )
}
