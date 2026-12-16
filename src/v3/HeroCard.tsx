import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'
import { LIQUID } from './Sections3'

/* ── Hero: product showcase ────────────────────────────────
   Peach stage. Headline, line and two actions on the left; on the
   right the model, cut out, holds the Treat product for the chosen
   concern on her palm, with the product card beside her. Until
   someone picks a concern, it cycles. */

const CYCLE = 3600
// the word the headline promises, per concern
const WORD: Record<ConcernId, string> = { breakouts: 'clear', dullness: 'glow', dryness: 'comfort', redness: 'calm' }
const src = (k: string) => `${import.meta.env.BASE_URL}img/${k}-400.webp`

/** One serum drop falls onto her palm beside the product, then a ripple spreads. */
function PalmDrop({ color }: { color: string }) {
  return (
    <span className="hx-drop-at" style={{ ['--liq' as string]: color }} aria-hidden>
      <motion.i
        className="hx-drop"
        initial={{ y: '-800%', opacity: 0, scaleY: 1 }}
        animate={{ y: ['-800%', '-800%', '0%', '0%'], opacity: [0, 1, 1, 0], scaleY: [1, 1.12, 0.55, 0.4], scaleX: [1, 0.92, 1.35, 1.5] }}
        transition={{ duration: 1.5, delay: 0.85, times: [0, 0.25, 0.62, 1], ease: ['easeOut', 'easeIn', 'easeOut'] }}
      />
      <motion.i
        className="hx-ripple"
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.2, 1.6], opacity: [0.85, 0] }}
        transition={{ duration: 1.1, delay: 0.85 + 1.5 * 0.62, ease: [0.22, 1, 0.36, 1] }}
      />
    </span>
  )
}

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function HeroCard() {
  const { picked, setPicked, openConsult } = useStore()
  const reduce = useReducedMotion()
  const [auto, setAuto] = useState(0)
  const [hold, setHold] = useState(false)
  const show: ConcernId = picked ?? CONCERNS[auto].id
  const name = CONCERNS.find((c) => c.id === show)!.name
  const routine = buildRoutine(show, 'am')
  const treat = routine.find((s) => s.step.id === 'treat')!.product!
  const sum = routineSummary(show, 'am')
  const pickedName = picked ? CONCERNS.find((c) => c.id === picked)!.name : null

  // no pick yet: her hand shows each concern's answer in turn
  useEffect(() => {
    if (picked || reduce || hold) return
    const t = window.setTimeout(() => setAuto((n) => (n + 1) % CONCERNS.length), CYCLE)
    return () => window.clearTimeout(t)
  }, [picked, reduce, hold, auto])

  const sec = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: sec, offset: ['start start', 'end start'] })
  const stageY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '6%'])
  const textY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '-14%'])

  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.9, ease: EASE } })
  const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.4, ease: EASE } }

  return (
    <section ref={sec} className="hx" id="top" aria-labelledby="hx-title">
      {/* a slow band of window light across the peach */}
      <span className="hx-light" aria-hidden />
      <motion.div className="hx-text" style={{ y: textY }}>
        <h1 id="hx-title" className="hx-h1" aria-label="Pick your skin. Get your steps.">
          {[
            <>Pick your skin.</>,
            <>
              Get your{' '}
              <motion.span className="hx-word" layout transition={{ layout: { duration: 0.6, ease: EASE } }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.em
                    key={WORD[show]}
                    className="hx-em"
                    initial={reduce ? { opacity: 0 } : { y: '70%', opacity: 0, filter: 'blur(6px)' }}
                    animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                    exit={reduce ? { opacity: 0 } : { y: '-70%', opacity: 0, filter: 'blur(6px)' }}
                    transition={{ duration: 0.7, ease: EASE }}
                  >
                    {WORD[show]}.
                  </motion.em>
                </AnimatePresence>
              </motion.span>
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
          <button className="o-pill o-pill-dark hx-go" onClick={() => openConsult(picked ? { concern: picked } : {})}>
            {pickedName ? `Build my ${pickedName.toLowerCase()} routine` : 'Build my routine'}
            <span className="hx-go-i">
              <Arrow />
            </span>
          </button>
        </motion.div>

        <motion.div className="hx-ask" {...rise(0.7)}>
          <p>What is your skin doing?</p>
          <ConcernPicker
            value={picked}
            onChange={setPicked}
            label="What is your skin doing?"
            className="hx-tags"
            chipClass="hx-tag"
            renderChip={(c, sel) => <span className={sel ? 'is-on' : !picked && c.id === show ? 'is-show' : ''}>{c.name}</span>}
          />
        </motion.div>
      </motion.div>

      <motion.div className="hx-stage" style={{ y: stageY }} onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
        <motion.div className="hx-woman" initial={reduce ? false : { opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.5, ease: EASE }}>
          {/* she breathes: a tiny sway pivoting at her shoulder, the product rides along on her palm */}
          <div className="hx-breathe">
          <Img k="f/hero-palm-cut" sizes="(max-width: 800px) 100vw, 60vw" alt="A woman holding out an open hand, a Skinorder product standing on her palm" priority />

          {/* the product on her palm */}
          <div className="hx-palm">
            <span className="hx-glow" aria-hidden />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={treat.id}
                className="hx-prod"
                style={{ transformPerspective: 800 }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -90, rotateY: -70, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -40, rotateY: 70, scale: 0.9, transition: { duration: 0.45, ease: EASE } }}
                transition={{ duration: 0.9, ease: EASE }}
              >
                <span className="hx-bob">
                  <Img k={treat.img} sizes="220px" alt={`${brandById(treat.brand).name} ${treat.name}`} />
                  {/* light glides across the bottle, masked to its shape */}
                  <span className="hx-glint" style={{ ['--src' as string]: `url(${src(treat.img)})` }} aria-hidden />
                </span>
              </motion.div>
            </AnimatePresence>
            {!reduce && <PalmDrop key={treat.id} color={LIQUID[treat.id] ?? '#f3f8ff'} />}
          </div>
          </div>
        </motion.div>

        {/* product card */}
        <motion.div className="hx-card" {...rise(0.9)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={treat.id} className="hx-card-in" {...swap}>
              <div className="hx-card-t">
                <span className="hx-card-k">Treat · for {name.toLowerCase()}</span>
                <span className="hx-card-n">{treat.name}</span>
                <span className="hx-card-p">
                  {brandById(treat.brand).name} · {money(treat.price)}
                </span>
              </div>
              <div className="hx-card-img">
                <Img k={treat.img} sizes="120px" alt="" />
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </section>
  )
}
