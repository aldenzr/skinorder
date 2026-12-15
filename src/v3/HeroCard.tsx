import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'

/* ── Hero: the product in her hand ─────────────────────────
   One peach section. The photo sits right, her open palm held out;
   the Treat product for the chosen concern stands on that palm and
   swaps when the concern changes. Until someone picks, it cycles. */

const CYCLE = 3600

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
  const photoY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '8%'])
  const textY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['0%', '-18%'])

  return (
    <section ref={sec} className="hc" id="top" aria-labelledby="hc-title">
      <motion.div className="hc-photo" style={{ y: photoY }} initial={reduce ? false : { opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, ease: EASE }}>
        <Img k="s/hero-palm" sizes="(max-width: 800px) 100vw, 80vw" alt="A woman holding out an open hand, a Skinorder product standing on her palm" priority />

        {/* the product on her palm */}
        <div className="hc-palm" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)}>
          <span className="hc-glow" aria-hidden />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={treat.id}
              className="hc-prod"
              style={{ transformPerspective: 800 }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -90, rotateY: -70, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -40, rotateY: 70, scale: 0.9, transition: { duration: 0.45, ease: EASE } }}
              transition={{ duration: 0.9, ease: EASE }}
            >
              <span className="hc-bob">
                <Img k={treat.img} sizes="200px" alt={`${brandById(treat.brand).name} ${treat.name}`} />
              </span>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="hc-tag-at">
          <AnimatePresence mode="wait" initial={false}>
            <motion.button
              key={treat.id}
              className="hc-label"
              onClick={() => openConsult({ concern: show })}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.15 }}
              aria-label={`${treat.name}, ${money(treat.price)}. Build a ${name.toLowerCase()} routine`}
            >
              <span className="hc-label-k">( Treat · for {name.toLowerCase()} )</span>
              <span className="hc-label-n">{treat.name}</span>
              <span className="hc-label-p">
                {brandById(treat.brand).name} · {money(treat.price)}
              </span>
              <span className="hc-label-go" aria-hidden>
                <svg width="12" height="12" viewBox="0 0 14 14">
                  <path d="M3.5 10.5l7-7M5 3.5h5.5V9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </motion.button>
          </AnimatePresence>
        </div>
      </motion.div>

      <motion.div className="hc-text" style={{ y: textY }}>
        <h1 id="hc-title" className="hc-h1">
          {[
            ['Pick your skin.', ''],
            ['Get your steps.', 'hc-b'],
          ].map(([l, c], i) => (
            <span className="o-line" key={i}>
              <motion.span className={c} initial={reduce ? false : { y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.25 + i * 0.1, duration: 1.1, ease: EASE }}>
                {l}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.div className="hc-sub" aria-live="polite" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8, ease: EASE }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={picked ?? 'none'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35, ease: EASE }}>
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

        <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.62, duration: 0.8, ease: EASE }}>
          <p className="hc-ask">What is your skin doing?</p>
          <ConcernPicker
            value={picked}
            onChange={setPicked}
            label="What is your skin doing?"
            className="hc-tags"
            chipClass="hc-tag"
            renderChip={(c, sel) => <span className={sel ? 'is-on' : !picked && c.id === show ? 'is-show' : ''}>{c.name}</span>}
          />
        </motion.div>

        <motion.div className="hc-cta" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.8, ease: EASE }}>
          <button className="o-pill o-pill-dark" onClick={() => openConsult(picked ? { concern: picked } : {})}>
            {pickedName ? `Build my ${pickedName.toLowerCase()} routine` : 'Build my routine'}
          </button>
          <a href="#shelf" className="o-pill o-pill-line hc-shop">
            Browse all eight products
          </a>
        </motion.div>
        <motion.p className="o-fine hc-fine" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.8 }}>
          Four questions · About two minutes · No account needed
        </motion.p>
      </motion.div>
    </section>
  )
}
