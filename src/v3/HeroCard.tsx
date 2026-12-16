import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'

/* ── Hero: product showcase ────────────────────────────────
   White stage. Headline, line and two actions on the left; on the
   right the model, cut out, holds the Treat product for the chosen
   concern on her palm. Three small cards float around her: a product
   close-up, the texture, and the product card. Until someone picks a
   concern, it cycles. */

const CYCLE = 3600
const TEX: Record<string, string> = { gel: 's/tex-gel', serum: 's/tex-serum', cream: 's/tex-cream', lotion: 's/tex-lotion', liquid: 's/tex-serum' }
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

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
      <motion.div className="hx-text" style={{ y: textY }}>
        <h1 id="hx-title" className="hx-h1">
          {['Pick your skin.', 'Get your steps.'].map((l, i) => (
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
          <a href="#shelf" className="o-pill o-pill-line">
            Browse products
            <svg width="11" height="12" viewBox="0 0 11 12" aria-hidden>
              <path d="M1 1.2v9.6c0 .5.5.8.9.5l7.6-4.8c.4-.3.4-.8 0-1L1.9.7C1.5.4 1 .7 1 1.2z" fill="currentColor" />
            </svg>
          </a>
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
                </span>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* close-up tile, like a detail shot */}
        <motion.figure className="hx-tile hx-tile-a" {...rise(0.9)}>
          <div className="hx-tile-img">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={treat.id} className="hx-zoom" initial={{ opacity: 0, scale: 1.15 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: EASE }}>
                <Img k={treat.img} sizes="280px" alt="" />
              </motion.div>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.figcaption key={treat.id} {...swap}>
              {treat.size} {cap(treat.texture)}
              <span>Size</span>
            </motion.figcaption>
          </AnimatePresence>
        </motion.figure>

        {/* texture tile with the accent band */}
        <motion.figure className="hx-tile hx-tile-b" {...rise(1.0)}>
          <div className="hx-tile-img">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={treat.texture} className="hx-zoom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: EASE }}>
                <Img k={TEX[treat.texture]} sizes="200px" alt="" />
              </motion.div>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.figcaption key={show} {...swap}>
              {cap(treat.texture)} texture,
              <span>picked for {name.toLowerCase()}.</span>
            </motion.figcaption>
          </AnimatePresence>
        </motion.figure>

        {/* product card */}
        <motion.div className="hx-card" {...rise(1.1)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={treat.id} className="hx-card-in" {...swap}>
              <div className="hx-card-t">
                <span className="hx-card-k">Treat · for {name.toLowerCase()}</span>
                <span className="hx-card-n">{treat.name}</span>
                <button className="hx-card-go" onClick={() => openConsult({ concern: show })} aria-label={`${treat.name}, ${money(treat.price)}. Build a ${name.toLowerCase()} routine`}>
                  Build routine
                </button>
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
