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
} from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId } from '../data/catalog'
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
// one product from each of the five brands
const FACES = ['p/krave-cleanser', 'p/byoma-serum', 'p/drjart-cicapair', 'p/supergoop-unseen', 'p/pc-bha']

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

export function HeroCard() {
  const { picked } = useStore()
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
  const steps = routine.filter((st) => st.product)
  const sum = routineSummary(show, 'am')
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
  // the name opens out as she comes forward (a transform, so the text never re-lays out while scrolling)
  const wordSpread = useTransform(s, [0, 1], [1, 1 + 0.06 * still])
  const herSY = useTransform(s, [0, 1], ['0%', `${10 * still}%`])
  const herScale = useTransform(s, [0, 1], [1, 1 + 0.05 * still])
  const cardSY = useTransform(s, [0, 1], ['0%', `${-60 * still}%`])
  const infoSY = useTransform(s, [0, 1], ['0%', `${-22 * still}%`])
  // a function, not a range: keeps this off the browser's scroll timeline, which mis-reads the hero's offset
  const fade = useTransform(s, (v) => (reduce ? 1 : Math.max(0, 1 - v * 2)))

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
        <motion.div className="hz-word-in" style={{ y: wordSY, scaleX: wordSpread }}>
          {WORD.map((ch, i) => [
            // phones set the name on two lines: skin / order
            i === 4 && <i className="hz-br" key="br" />,
            <span className="hz-ch" key={i}>
              <motion.span
                initial={reduce ? false : { y: '62%', opacity: 0, filter: 'blur(8px)' }}
                animate={intro ? { y: '62%', opacity: 0, filter: 'blur(8px)' } : { y: '0%', opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: (INTRO ? 0.05 : 0.15) + Math.abs(i - 4) * 0.06, duration: 1.4, ease: EASE }}
              >
                {ch}
              </motion.span>
            </span>,
          ])}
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
              {/* the whole morning routine, fanned out in step order; the Treat (the one on her palm) stands forward */}
              <AnimatePresence initial={false}>
                {steps.map((st, i) => {
                  const mid = (steps.length - 1) / 2
                  const isTreat = st.step.id === 'treat'
                  return (
                    <motion.div
                      key={`${show}-${st.product!.id}`}
                      className={`hz-fan${isTreat ? ' is-treat' : ''}`}
                      style={{ left: `${4 + i * (62 / Math.max(1, steps.length - 1))}%`, zIndex: isTreat ? 9 : 5 - Math.abs(i - mid) }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 30, rotateY: -50, rotate: (i - mid) * 5 }}
                      animate={{
                        opacity: 1,
                        y: isTreat ? -6 : 0,
                        rotateY: 0,
                        rotate: (i - mid) * 5,
                        transition: { delay: reduce ? 0 : IN.delay + i * 0.07, duration: IN.duration, ease: EASE },
                      }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -16, rotateY: 50, transition: { duration: OUT, delay: i * 0.04, ease: EASE_OUT } }}
                    >
                      <Img k={st.product!.img} sizes="90px" alt="" />
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
            <div className="hz-card-t">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={show} {...swap}>
                  <span className="hz-card-k">Morning · for {name.toLowerCase()}</span>
                  <span className="hz-card-n">Your {name.toLowerCase()} routine</span>
                  <span className="hz-card-p">
                    {steps.length} steps<span className="hz-card-b"> · {sum.brands} brands</span> · {money(sum.total)}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
            {/* the clock: draws across over one turn, then the next concern comes up; a pick holds it */}
            <span className="hz-clock" aria-hidden>
              {!reduce &&
                !intro &&
                (picked ? (
                  <i key={`set-${picked}`} className="is-set" />
                ) : (
                  <i key={`run-${show}`} style={{ animationPlayState: hold ? 'paused' : 'running' }} onAnimationEnd={next} />
                ))}
            </span>
          </motion.aside>
        </motion.div>
      </motion.div>

      {/* bottom left: the routine in one figure, the brands behind it, the promise */}
      <motion.div className="hz-lead" style={{ y: infoSY, opacity: fade }}>
        <motion.p className="hz-stat" {...come(0.05)}>
          04<sup>steps</sup>
        </motion.p>
        <motion.p className="hz-stat-l" {...come(0.12)}>
          One routine, morning and night.
        </motion.p>
        <motion.div className="hz-brands" {...come(0.2)}>
          <span className="hz-faces" aria-hidden>
            {FACES.map((k) => (
              <i key={k}>
                <Img k={k} sizes="44px" alt="" />
              </i>
            ))}
          </span>
          <span className="hz-brands-n">5 brands</span>
        </motion.div>
        <h1 id="hx-title" className="hz-h1" aria-label="Pick your skin. Get your steps.">
          {[<>Pick your skin.</>, <>Get your <em className="hx-em">steps.</em></>].map((l, i) => (
            <span className="o-line" key={i}>
              <motion.span
                initial={reduce ? false : { y: '105%', opacity: 0, filter: 'blur(8px)' }}
                animate={intro ? { y: '105%', opacity: 0, filter: 'blur(8px)' } : { y: 0, opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: (INTRO ? 0.25 : 0.7) + i * 0.1, duration: 1.1, ease: EASE }}
              >
                {l}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.div className="hz-sub" aria-live="polite" {...come(0.4)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={picked ?? 'none'} {...swap}>
              {picked
                ? `Your ${pickedName!.toLowerCase()} morning, from ${brands.join(', ')}.`
                : 'Tell us about your skin. We build the routine from brands we trust.'}
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* bottom centre: the way on */}
      <motion.a className="hz-down" href="#routine" style={{ opacity: fade }} {...come(0.8, 8)}>
        Explore <em>the routine</em>
        <span aria-hidden />
      </motion.a>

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

    </section>
  )
}
