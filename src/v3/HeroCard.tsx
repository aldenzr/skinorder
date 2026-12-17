import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { CONCERNS, buildRoutine, money, productById, routineSummary, type ConcernId } from '../data/catalog'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'
import { HELD, HOLD } from './heroHold'
import './hero.css'

/* ── Hero: the campaign ───────────────────────────────────
   After Sincère's beauty campaign: the brand's name set huge and pale across the page,
   one portrait in the middle standing in front of it, and small, useful pieces of
   information placed around her. She holds a Skinorder product up by her face and works
   through the line, product by product; a framed card beside her names the routine, and
   the four concerns take turns. Once a concern is picked she holds its Treat.
   Three depths (the name, her, the card) answer the pointer and the scroll at
   different rates, so the page reads as layers in space. */

const CYCLE = 5200
// the card's products turn in on this beat
const IN = { delay: 0.22, duration: 1 }
const OUT = 0.4
const EASE_OUT: [number, number, number, number] = [0.4, 0, 1, 1]
// her hand moves on to the next product twice per concern, so one round of concerns shows the whole line
const HOLD_EVERY = CYCLE / 2
const pct = (n: number) => `${(n * 100).toFixed(3)}%`
const WORD = ['s', 'k', 'i', 'n', 'o', 'r', 'd', 'e', 'r']

// each concern has its own light in the card's window
const TINT: Record<ConcernId, string> = {
  breakouts: '#e9e4ef',
  dullness: '#f7e7cf',
  dryness: '#e1ebf2',
  redness: '#e2ede5',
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
  const { picked, openConsult } = useStore()
  const reduce = useReducedMotion()
  // after the opening sequence, everything but her waits for the hand-over, then comes in
  const [auto, setAuto] = useState(0)
  const [hold, setHold] = useState(false)
  const show: ConcernId = picked ?? CONCERNS[auto].id
  const idx = CONCERNS.findIndex((c) => c.id === show)
  const name = CONCERNS[idx].name
  const routine = buildRoutine(show, 'am')
  const treat = routine.find((s) => s.step.id === 'treat')!.product!
  const steps = routine.filter((st) => st.product)
  const sum = routineSummary(show, 'am')
  const pickedName = picked ? CONCERNS.find((c) => c.id === picked)!.name : null

  // no pick yet: her hand shows each concern's answer in turn; the line under the button is the clock
  const next = () => setAuto((n) => (n + 1) % CONCERNS.length)

  // what's in her hand: the whole line in routine order; once a concern is picked, its Treat
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (picked || hold) return
    const t = window.setInterval(() => setTurn((n) => (n + 1) % HELD.length), HOLD_EVERY)
    return () => window.clearInterval(t)
  }, [picked, hold])
  const heldId: string = picked && (HELD as readonly string[]).includes(treat.id) ? treat.id : HELD[turn]
  const held = productById(heldId)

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
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.35 + d, duration: 1, ease: EASE },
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
                animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: 0.15 + Math.abs(i - 4) * 0.06, duration: 1.4, ease: EASE }}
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
            className="hm-photo"
            initial={reduce ? false : { opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, ease: EASE }}
            onPointerEnter={() => setHold(true)}
            onPointerLeave={() => setHold(false)}
          >
            <Img k="f/hero-model" sizes="(max-width: 800px) 207vw, max(100vw, 178svh)" alt="A woman holding a Skinorder product up beside her face" priority />
            {/* her hand with the product in it: one layer per product over the same spot of the photo, crossfading */}
            <div className="hm-hold" style={{ left: pct(HOLD.x), top: pct(HOLD.y), width: pct(HOLD.w), height: pct(HOLD.h) }}>
              {HELD.map((id) => {
                const on = id === heldId
                return (
                  <motion.div
                    key={id}
                    className="hm-hold-in"
                    aria-hidden={!on}
                    initial={false}
                    animate={on ? { opacity: 1, filter: 'blur(0px)' } : { opacity: 0, filter: reduce ? 'blur(0px)' : 'blur(3px)' }}
                    transition={on ? { duration: 1.1, ease: EASE } : { duration: 0.9, delay: 0.15, ease: EASE }}
                    style={{ zIndex: on ? 2 : 1 }}
                  >
                    <Img k={`f/hold-${id}`} sizes="(max-width: 800px) 25vw, 12vw" alt={on ? `Skinorder ${held.name}` : ''} priority />
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* bottom right: the framed card with the whole routine */}
      <motion.div className="hz-card-wrap" style={{ x: cardX, y: cardY }}>
        <motion.div className="hz-card-pos" style={{ y: cardSY, opacity: fade }}>
          <motion.aside
            className="hz-card"
            aria-live="polite"
            style={{ rotateX: cardRX, rotateY: cardRY, transformPerspective: 900 }}
            initial={reduce ? false : { opacity: 0, rotateY: -24, x: 40 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            transition={{ delay: 0.6, duration: 1.3, ease: EASE }}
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
                    {steps.length} steps · {money(sum.total)}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
            {/* the clock: draws across over one turn, then the next concern comes up; a pick holds it */}
            <span className="hz-clock" aria-hidden>
              {!reduce &&
                (picked ? (
                  <i key={`set-${picked}`} className="is-set" />
                ) : (
                  <i key={`run-${show}`} style={{ animationPlayState: hold ? 'paused' : 'running' }} onAnimationEnd={next} />
                ))}
            </span>
          </motion.aside>
        </motion.div>
      </motion.div>

      {/* bottom left: what we do, the way in */}
      <motion.div className="hz-lead" style={{ y: infoSY, opacity: fade }}>
        <h1 id="hx-title" className="hz-h1" aria-label="Your skin. Your routine.">
          {[<>Your skin.</>, <>Your <em className="hx-em">routine.</em></>].map((l, i) => (
            <span className="o-line" key={i}>
              <motion.span
                initial={reduce ? false : { y: '105%', opacity: 0, filter: 'blur(8px)' }}
                animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: 0.5 + i * 0.1, duration: 1.1, ease: EASE }}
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
                ? `Your ${pickedName!.toLowerCase()} morning, in ${steps.length} steps from our own line.`
                : 'Tell us your skin concerns. We match the right Skinorder products and set them out in the order you apply them.'}
            </motion.p>
          </AnimatePresence>
        </motion.div>
        <motion.button type="button" className="hz-cta" onClick={() => openConsult()} {...come(0.5, 10)}>
          Find your routine
          <span className="hz-cta-ar" aria-hidden>
            →
          </span>
        </motion.button>
      </motion.div>

      {/* bottom centre: the way on */}
      <motion.a className="hz-down" href="#routine" style={{ opacity: fade }} {...come(0.8, 8)}>
        Explore <em>the routine</em>
        <span aria-hidden />
      </motion.a>


    </section>
  )
}
