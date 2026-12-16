import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimate, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId } from '../data/catalog'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'

/* ── Hero: product showcase ────────────────────────────────
   White stage with a faint warm bloom. Headline, line and two actions on the left; on the
   right the model, cut out, holds the Treat product for the chosen
   concern on her palm, with the product card beside her. Until
   someone picks a concern, it cycles. */

const CYCLE = 5200
// the bottle's turn-in on her palm; the product card's image lifts on the same beat
const IN = { delay: 0.22, duration: 1 }
const OUT = 0.4
const EASE_OUT: [number, number, number, number] = [0.4, 0, 1, 1]
// the word the headline promises, per concern
const WORD: Record<ConcernId, string> = { breakouts: 'clear', dullness: 'glow', dryness: 'comfort', redness: 'calm' }
const src = (k: string) => `${import.meta.env.BASE_URL}img/${k}-400.webp`

// her hand answers the product's weight: bigger bottles press the palm down further and settle more slowly
const heft = (size: string) => {
  const ml = Math.min(parseFloat(size) || 30, 120)
  return { dip: 0.7 + (ml / 120) * 1.5, settle: 1.5 + (ml / 120) * 0.4 }
}

// a ring of words that slowly revolves round the backdrop disc and passes behind her
const RING = 'M50,50 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0'
const RING_LEN = 2 * Math.PI * 46
const WORDS = 'PICK YOUR SKIN · GET YOUR STEPS · CLEAR · GLOW · COMFORT · CALM · '
function Orbit() {
  return (
    <svg className="hx-orbit" viewBox="0 0 100 100" aria-hidden>
      <defs>
        <path id="hx-ring" d={RING} />
      </defs>
      <text className="hx-orbit-l">
        <textPath href="#hx-ring" textLength={RING_LEN} lengthAdjust="spacing">
          {WORDS.repeat(2)}
        </textPath>
      </text>
      <text className="hx-orbit-s">
        <textPath href="#hx-ring" textLength={RING_LEN} lengthAdjust="spacing">
          {WORDS + 'SKINORDER · '}
        </textPath>
      </text>
    </svg>
  )
}

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function HeroCard() {
  const { picked, openConsult } = useStore()
  const reduce = useReducedMotion()
  const [auto, setAuto] = useState(0)
  const [hold, setHold] = useState(false)
  const show: ConcernId = picked ?? CONCERNS[auto].id
  const name = CONCERNS.find((c) => c.id === show)!.name
  const routine = buildRoutine(show, 'am')
  const treat = routine.find((s) => s.step.id === 'treat')!.product!
  const sum = routineSummary(show, 'am')
  const pickedName = picked ? CONCERNS.find((c) => c.id === picked)!.name : null

  // no pick yet: her hand shows each concern's answer in turn. The countdown line under the
  // main button is the clock: when it finishes, the next concern comes up (one timer, never out of step).
  const next = () => setAuto((n) => (n + 1) % CONCERNS.length)

  // the catch: as the old bottle lifts off the hand rises a touch, then dips as the new one lands
  // (the bottle lands ~0.7s in) and settles back; how far and how slowly depends on the bottle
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

  const sec = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: sec, offset: ['start start', 'end start'] })
  const stageY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '6%'])
  const textY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '-14%'])

  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.9, ease: EASE } })
  // product card: the image rises on the bottle's beat, the words settle 100ms after it
  const cardImg = {
    out: reduce ? { opacity: 0 } : { opacity: 0, y: 14 },
    in: { opacity: 1, y: 0, transition: { delay: reduce ? 0 : IN.delay, duration: reduce ? 0.3 : IN.duration, ease: EASE } },
    gone: { opacity: 0, y: reduce ? 0 : -8, transition: { duration: OUT, ease: EASE_OUT } },
  }
  const cardText = {
    out: reduce ? { opacity: 0 } : { opacity: 0, y: 6 },
    in: { opacity: 1, y: 0, transition: { delay: reduce ? 0 : IN.delay + 0.1, duration: reduce ? 0.3 : 0.75, ease: EASE } },
    gone: { opacity: 0, transition: { duration: OUT * 0.75, ease: EASE_OUT } },
  }
  const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.4, ease: EASE } }

  return (
    <section ref={sec} className="hx" id="top" aria-labelledby="hx-title" style={{ ['--cycle' as string]: `${CYCLE}ms` }}>
      <motion.div className="hx-text" style={{ y: textY }}>
        <h1 id="hx-title" className="hx-h1" aria-label="Pick your skin. Get your steps.">
          {[
            <>Pick your skin.</>,
            <>
              Get your{' '}
              <span className="hx-word">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.em
                    key={WORD[show]}
                    className="hx-em"
                    initial={reduce ? { opacity: 0 } : { y: '0.18em', opacity: 0 }}
                    animate={{ y: 0, opacity: 1, transition: { duration: 0.55, ease: EASE } }}
                    exit={reduce ? { opacity: 0 } : { y: '-0.14em', opacity: 0, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } }}
                  >
                    {WORD[show]}.
                  </motion.em>
                </AnimatePresence>
              </span>
            </>,
          ].map((l, i) => (
            <span className="o-line" key={i}>
              <motion.span initial={reduce ? false : { y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.2 + i * 0.1, duration: 1.1, ease: EASE }}>
                {l}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.div className="hx-sub" aria-live="polite" {...rise(0.45)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={picked ?? 'none'} {...swap}>
              {picked ? (
                <>
                  Your {pickedName!.toLowerCase()} morning: {[...new Set(routine.filter((s) => s.product).map((s) => brandById(s.product!.brand).name))].join(', ')}. {sum.count} products, {money(sum.total)}.
                </>
              ) : (
                "Tell us what's bothering your skin. We'll build your morning and night routine from the brands we trust, step by step."
              )}
            </motion.p>
          </AnimatePresence>
        </motion.div>

        <motion.div className="hx-cta" {...rise(0.58)}>
          <span className="hx-go-wrap">
            <button className="o-pill o-pill-dark hx-go" onClick={() => openConsult(picked ? { concern: picked } : {})}>
              {pickedName ? `Build my ${pickedName.toLowerCase()} routine` : 'Build my routine'}
              <span className="hx-go-i">
                <Arrow />
              </span>
            </button>
            {/* countdown: a plain line under the button that draws across over one cycle */}
            {!reduce &&
              (picked ? (
                // a manual pick holds: the line draws once and stays
                <i key={`set-${picked}`} className="hx-tick is-set" aria-hidden />
              ) : (
                <i key={`run-${show}`} className="hx-tick" style={{ animationPlayState: hold ? 'paused' : 'running' }} onAnimationEnd={next} aria-hidden />
              ))}
          </span>
        </motion.div>

      </motion.div>

      <motion.div className="hx-stage" style={{ y: stageY }} onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
        <motion.div className="hx-woman" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, ease: EASE }}>
          {/* the ring fades out low down, where the photo fades, so words never show through her */}
          <span className="hx-orbit-wrap">
            <Orbit />
          </span>
          {/* her body and face stay still */}
          <div className="hx-body">
            <Img k="f/hero-palm-body" sizes="(max-width: 800px) 100vw, 60vw" alt="A woman holding out an open hand, a Skinorder product standing on her palm" priority />
          </div>

          {/* her hand, bending at the wrist, with the product riding on her palm */}
          <div className="hx-arm" ref={arm}>
            <div className="hx-arm-idle" style={{ ['--sway' as string]: `${-(0.3 + dip * 0.22).toFixed(2)}deg`, ['--sway-t' as string]: `${(4.2 + dip).toFixed(2)}s` }}>
              <span className="hx-hand">
                <Img k="f/hero-palm-hand" sizes="(max-width: 800px) 48vw, 28vw" alt="" priority />
              </span>

              {/* the product on her palm */}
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
                    {/* contact shadow on her palm, breathing with the bottle's float */}
                    <span className="hx-contact" aria-hidden />
                    <span className="hx-bob">
                      <Img k={treat.img} sizes="220px" alt={`${brandById(treat.brand).name} ${treat.name}`} />
                      {/* light glides across the bottle, masked to its shape */}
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

        {/* product card */}
        <motion.div className="hx-card" {...rise(0.9)}>
          <AnimatePresence initial={false}>
            <motion.div key={treat.id} className="hx-card-in" initial="out" animate="in" exit="gone">
              <motion.div className="hx-card-t" variants={cardText}>
                <span className="hx-card-k">Treat · for {name.toLowerCase()}</span>
                <span className="hx-card-n">{treat.name}</span>
                <span className="hx-card-p">
                  {brandById(treat.brand).name} · {money(treat.price)}
                </span>
              </motion.div>
              <motion.div className="hx-card-img" variants={cardImg}>
                <Img k={treat.img} sizes="120px" alt="" />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </section>
  )
}
