import { useEffect } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId, type Product, type StepId } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { Arrow } from '../components/icons'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'
import './Hero.css'

const NOTE: Record<ConcernId, string> = {
  breakouts: 'Clogged pores, spots that keep coming back',
  dullness: 'Tired, uneven, no light in it',
  dryness: 'Tight after washing, flaky by noon',
  redness: 'Flushes easily, reacts to most things',
}

/* ── Turntable ─────────────────────────────────────────────
   Hero A's orbit, made physical: the morning routine stands on a
   travertine turntable. Picking a concern spins the table until that
   concern's Treat product faces you, and the new product drops onto it. */
const R = 128 // radius products stand on (px, world units)
const SLOT: Record<StepId, number> = { cleanse: 0, treat: 90, hydrate: 180, protect: 270 }
const HEIGHT: Record<string, number> = {
  'so-cleanser': 190,
  'so-exfoliant': 214,
  'so-brightening': 150,
  'so-hydrating': 150,
  'so-soothing': 158,
  'so-gel-cream': 168,
  'so-cream': 160,
  'so-sunscreen': 160,
}
const TILT = 18 // camera looks down on the table by this much
const FRONT = -SLOT.treat

function Standing({ p, n, a, rot }: { p: Product; n: number; a: number; rot: MotionValue<number> }) {
  const transform = useTransform(rot, (r) => `rotateY(${r + a}deg) translateZ(${R}px) rotateY(${-(r + a)}deg) rotateX(${TILT}deg)`)
  const shadow = useTransform(rot, (r) => `rotateY(${r + a}deg) translateZ(${R}px) rotateX(90deg) translateZ(1px)`)
  const h = HEIGHT[p.id] ?? 160
  return (
    <>
      <motion.span className="tt-shadow" style={{ transform: shadow }} aria-hidden />
      <motion.div className="tt-item" style={{ transform }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={p.id}
            className="tt-prod"
            style={{ height: h }}
            initial={{ y: -150, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -70, opacity: 0, transition: { duration: 0.35, ease: EASE } }}
            transition={{ type: 'spring', stiffness: 170, damping: 15, mass: 0.9, delay: 0.55 }}
          >
            <Img k={p.img} sizes="120px" alt="" />
          </motion.div>
        </AnimatePresence>
        <span className="mono tt-n">0{n}</span>
      </motion.div>
    </>
  )
}

function Turntable({ concern, active }: { concern: ConcernId; active: boolean }) {
  const reduce = useReducedMotion()
  const rot = useMotionValue(FRONT + 38)
  const disc = useTransform(rot, (r) => `rotateX(90deg) rotateZ(${-r}deg)`)
  const routine = buildRoutine(concern, 'am')

  useEffect(() => {
    if (!active) {
      if (reduce) return
      // idle: the table turns slowly until someone picks
      const c = animate(rot, [rot.get(), rot.get() - 360], { duration: 60, ease: 'linear', repeat: Infinity })
      return () => c.stop()
    }
    const cur = rot.get()
    // next alignment with the Treat slot facing front, at least half a turn away so the change reads as motion
    let target = FRONT + 360 * Math.ceil((cur - FRONT) / 360)
    while (cur - target < 180) target -= 360
    if (reduce) {
      rot.set(target)
      return
    }
    const c = animate(rot, target, { type: 'spring', stiffness: 26, damping: 11, mass: 1.1 })
    return () => c.stop()
  }, [active, concern, reduce, rot])

  return (
    <div className="tt" aria-hidden>
      <div className="tt-world" style={{ transform: `rotateX(${-TILT}deg)` }}>
        <span className="tt-floor" />
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className="tt-edge" style={{ transform: `translateY(${(14 - i) * 1.6}px) rotateX(90deg)` }} />
        ))}
        <motion.span className="tt-disc" style={{ transform: disc }} />
        {routine.map((s) => s.product && <Standing key={s.step.id} p={s.product} n={s.step.n} a={SLOT[s.step.id]} rot={rot} />)}
      </div>
    </div>
  )
}

/** Hero A, "Daylight": the campaign plate, the concern index and the turntable. */
export function Hero() {
  const { picked, setPicked, openConsult } = useStore()
  const show: ConcernId = picked ?? 'breakouts'
  const routine = buildRoutine(show, 'am')
  const sum = routineSummary(show, 'am')
  const name = CONCERNS.find((c) => c.id === show)!.name

  return (
    <section className="dh" id="top" aria-labelledby="dh-title" data-c={picked ?? 'none'}>
      <div className="dh-head">
        <motion.p className="mono d-k" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }}>
          <b>Nº 01</b> A routine store · Five brands · Four steps
        </motion.p>
        <h1 id="dh-title" className="d-display dh-title">
          {[<>Skincare,</>, <>in the right <em>order.</em></>].map((l, i) => (
            <span className="dh-line" key={i}>
              <motion.span initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.25 + i * 0.12, duration: 1.1, ease: EASE }}>
                {l}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p className="dh-sub" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8, ease: EASE }}>
          Tell us what your skin is doing. We build the morning and night routine from five brands we trust, and send it in the order you use it.
        </motion.p>
      </div>

      <div className="dh-plate">
        <motion.div className="dh-photo" initial={{ scale: 1.12, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 2.2, ease: EASE }}>
          <Img k="s/d-hero" sizes="(max-width: 900px) 100vw, 60vw" alt="Woman with eyes closed, morning light through blinds across her shoulders" priority />
        </motion.div>
        <div className="dh-grade" aria-hidden />
        <AnimatePresence>
          <motion.div key={picked ?? 'none'} className="dh-sweep" aria-hidden initial={{ x: '-70%', opacity: 0 }} animate={{ x: '70%', opacity: [0, 1, 0] }} transition={{ duration: 1.8, ease: EASE }} />
        </AnimatePresence>
        <div className="dh-blinds" aria-hidden />

        <p className="mono dh-credit">Photo · Hannah Bickmore</p>
      </div>

      <div className="dh-mid" aria-live="polite">
        <p className="mono d-k">
          <b>Fig. 01</b> {picked ? `Your morning · ${name}` : 'A morning, in order'}
        </p>
        <ol className="dh-steps">
          {routine.map((s, i) => (
            <li key={s.step.id} className={s.step.id === 'treat' ? 'is-treat' : ''}>
              <span className="mono">0{s.step.n}</span>
              <span className="dh-steps-name">{s.step.name}</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={s.product?.id ?? 'none'}
                  className="dh-steps-prod"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.4, delay: i * 0.05, ease: EASE }}
                >
                  {s.product ? (
                    <>
                      {brandById(s.product.brand).name}
                      <i>{s.product.short}</i>
                    </>
                  ) : null}
                </motion.span>
              </AnimatePresence>
              <span className="mono dh-steps-price">{s.product ? money(s.product.price) : ''}</span>
            </li>
          ))}
        </ol>
        <p className="mono dh-sum">
          {sum.count} products · {sum.brands} brands · {money(sum.total)}
        </p>
      </div>

      <div className="dh-set">
        <Turntable concern={show} active={!!picked} />
      </div>

      <div className="dh-index">
        <p className="mono d-k dh-index-k">
          <b>Start here</b> What is your skin doing?
        </p>
        <ConcernPicker
          value={picked}
          onChange={setPicked}
          label="What is your skin doing?"
          className="dh-list"
          chipClass="dh-row"
          renderChip={(c, sel) => (
            <>
              <span className="mono dh-row-n">0{CONCERNS.indexOf(c) + 1}</span>
              <span className="dh-row-name">{c.name}</span>
              <span className="dh-row-note">{NOTE[c.id]}</span>
              <motion.span className="dh-row-mark" animate={{ scaleX: sel ? 1 : 0 }} transition={{ duration: 0.6, ease: EASE }} />
            </>
          )}
        />
        <div className="dh-actions">
          <button className="btn" onClick={() => openConsult(picked ? { concern: picked } : {})}>
            {picked ? `Build my ${name.toLowerCase()} routine` : 'Start the Skin Consult'}
            <span className="btn-dot">
              <Arrow />
            </span>
          </button>
          <a href="#shelf" className="d-link">
            Or browse the shelf
          </a>
        </div>
      </div>
    </section>
  )
}
