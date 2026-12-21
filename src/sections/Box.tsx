import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useSpring, useTransform } from 'motion/react'
import { CONCERNS, PLAN_LABEL, STEPS, money, routineSummary, type ConcernId, type Plan } from '../data/catalog'
import { SectionHead } from '../components/SectionHead'
import { ConcernPicker } from '../components/ConcernPicker'
import { Symbol, Wordmark } from '../components/Logo'
import { Img } from '../lib/Img'
import { EASE, Reveal } from '../lib/Reveal'
import { Arrow } from '../components/icons'
import { useStore } from '../state/store'
import './Box.css'

const CADENCE = [
  { weeks: 6, label: '6 weeks' },
  { weeks: 8, label: '8 weeks' },
  { weeks: 10, label: '10 weeks' },
  { weeks: 0, label: 'Just once' },
]
const shipDate = (weeks: number) => {
  const d = new Date()
  d.setDate(d.getDate() + weeks * 7)
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
}

/** 09 · Routine box & refills. */
export function Box({ n = "09" }: { n?: string }) {
  // the v3 page passes an empty number and gets the pared-back version
  const lean = n === ''
  const { picked, addRoutine, setCartOpen, openConsult } = useStore()
  const [concern, setConcern] = useState<ConcernId>(picked ?? 'breakouts')
  const [plan, setPlan] = useState<Plan>('both')
  const [cadence, setCadence] = useState(8)
  const [added, setAdded] = useState(false)
  // follow the concern picked on the hero or in the consult
  useEffect(() => {
    if (picked) setConcern(picked)
  }, [picked])
  const sum = routineSummary(concern, plan)
  const name = CONCERNS.find((c) => c.id === concern)!.name

  const add = () => {
    const ms = addRoutine(concern, plan, { weeks: cadence || undefined })
    setAdded(true)
    window.setTimeout(() => setCartOpen(true), ms ? ms + 150 : 350)
    window.setTimeout(() => setAdded(false), 2400)
  }

  return (
    <section id="refills" className="sec bx-sec" aria-labelledby="bx-title">
      <div className="wrap">
        <SectionHead
          n={n}
          label={lean ? '' : 'Routine box & refills'}
          id="bx-title"
          title={['One box.', <em key="e">Your whole routine.</em>]}
          aside={lean ? undefined : <p>Everything for your routine, packed in step order, with a card that tells you what goes first. Refill it when it runs out.</p>}
        />

        <div className="bx-grid">
          <BoxStage lean={lean} concern={concern} plan={plan} name={name} products={sum.products.map((p) => ({ id: p.id, img: p.img, step: p.step }))} />

          <div className="bx-panel">
            <div className="bx-field">
              <p className="mono bx-k">Skin concern</p>
              <ConcernPicker value={concern} onChange={setConcern} className="bx-chips" label="Box for which concern" />
            </div>
            <div className="bx-field">
              <p className="mono bx-k">Routine</p>
              <div className="bx-seg" role="radiogroup" aria-label="Which half of the day">
                {(['both', 'am', 'pm'] as Plan[]).map((p) => (
                  <button key={p} role="radio" aria-checked={plan === p} onClick={() => setPlan(p)}>
                    {PLAN_LABEL[p]}
                  </button>
                ))}
              </div>
            </div>

            <div className="bx-price" aria-live="polite">
              <div>
                <p>
                  {sum.count} products, in order of use
                </p>
                <p className="muted">
                  Bought separately <s>{money(sum.total)}</s>
                </p>
              </div>
              <p className="bx-big">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={sum.box} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                    {money(sum.box)}
                  </motion.span>
                </AnimatePresence>
                <span className="mono">{lean ? '10% off' : 'Demo · 10% off'}</span>
              </p>
            </div>

            <div className="bx-field">
              <p className="mono bx-k">Refill every</p>
              <div className="bx-seg bx-cad" role="radiogroup" aria-label="Refill cadence">
                {CADENCE.map((c) => (
                  <button key={c.weeks} role="radio" aria-checked={cadence === c.weeks} onClick={() => setCadence(c.weeks)}>
                    {c.label}
                  </button>
                ))}
              </div>
              {lean && (
                <p className="bx-note">
                  {cadence ? <>Next box around {shipDate(cadence)}. Swap a product or skip a step anytime.</> : <>One box, no refills. Add them later anytime.</>}
                </p>
              )}
              {!lean && <p className="bx-note">
                {cadence ? (
                  <>
                    Next box ships around <b>{shipDate(cadence)}</b>. 10% off every refill. Swap a product or skip a step anytime (demo).
                  </>
                ) : (
                  <>One box, no refills. You can always add them later (demo).</>
                )}
              </p>}
            </div>

            <div className="bx-actions">
              <button className="btn" onClick={add}>
                {added ? 'Added to cart' : cadence ? 'Set up refills' : 'Add box to cart'}
                <span className="btn-dot">
                  <Arrow />
                </span>
              </button>
              {!lean && (
                <button className="btn-ghost" onClick={() => openConsult()}>
                  Not sure? Find your routine
                </button>
              )}
            </div>
          </div>
        </div>

        {!lean && <div className="bx-extras">
          <Reveal className="bx-extra">
            <div className="bx-mailer" aria-hidden>
              <div className="bx-mailer-top" />
              <div className="bx-mailer-front">
                <Symbol size={26} />
                <span className="mono">Handle with care · in order</span>
              </div>
              <span className="bx-tape" />
            </div>
            <div>
              <h3>The shipping box</h3>
              <p>A plain kraft mailer with the routine box inside.</p>
            </div>
          </Reveal>
          <Reveal className="bx-extra" delay={0.1}>
            <div className="bx-kit" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.id} className={`bx-sachet step-${s.id}`} style={{ rotate: `${(i - 1.5) * 5}deg` }}>
                  <i className="mono">0{s.n}</i>
                  <b>{s.name}</b>
                </span>
              ))}
            </div>
            <div>
              <h3>The sample kit</h3>
              <p>Four small sachets, one per step, to try before the full sizes. A concept for now, not for sale.</p>
            </div>
          </Reveal>
        </div>}
      </div>
    </section>
  )
}

/** The CSS 3D routine box. Drag or move over it to turn it. */
function BoxStage({ lean, concern, plan, name, products }: { lean?: boolean; concern: ConcernId; plan: Plan; name: string; products: { id: string; img: string; step: string }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const ry = useSpring(-24, { stiffness: 90, damping: 18 })
  const rx = useSpring(-16, { stiffness: 90, damping: 18 })
  const transform = useTransform([rx, ry], ([x, y]) => `rotateX(${x}deg) rotateY(${y}deg)`)
  const dragging = useRef(false)

  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' && !dragging.current) return
    const r = ref.current!.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    ry.set(-24 + px * 56)
    rx.set(-16 - py * 14)
  }
  const reset = () => {
    dragging.current = false
    ry.set(-24)
    rx.set(-16)
  }
  const nudge = (d: number) => ry.set(Math.max(-60, Math.min(20, ry.get() + d)))

  return (
    <div
      ref={ref}
      className="bx-stage"
      onPointerMove={move}
      onPointerDown={() => (dragging.current = true)}
      onPointerUp={() => (dragging.current = false)}
      onPointerLeave={reset}
      tabIndex={0}
      role="img"
      aria-label={`The Skinorder routine box for ${name.toLowerCase()}, ${PLAN_LABEL[plan]}. Use the left and right arrow keys to turn it.`}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') nudge(-10)
        if (e.key === 'ArrowRight') nudge(10)
      }}
    >
      <div className="bx-floor" />
      <div className="bx-scene">
        <motion.div className="bx" style={{ transform }}>
          <div className="bx-face bx-bottom" />
          <div className="bx-face bx-back" />
          <div className="bx-face bx-left" />
          <div className="bx-face bx-right" />
          <div className="bx-items">
            <AnimatePresence initial={false}>
              {products.map((p, i) => (
                <motion.span
                  key={concern + plan + p.id}
                  className="bx-item"
                  style={{ left: `${10 + (i * 80) / Math.max(1, products.length - 1)}%`, x: '-50%', z: i % 2 ? -34 : 6 }}
                  initial={{ y: -260, opacity: 0 }}
                  animate={inView ? { y: 0, opacity: 1 } : { y: -260, opacity: 0 }}
                  exit={{ y: -200, opacity: 0, transition: { duration: 0.3 } }}
                  transition={{ delay: 0.5 + i * 0.08, type: 'spring', stiffness: 120, damping: 16 }}
                >
                  <Img k={p.img} sizes="90px" alt="" />
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
          <div className="bx-face bx-front">
            <div className="bx-brand">
              <Symbol size={30} />
              {/* printed wordmark: main drawing; the box shrinks on phones, so it switches to the navbar drawing there.
                  Scaled from 32.7 rather than 30 so the print matches the approved mockup (a touch larger than the header ratio). */}
              <span className="bx-wm bx-wm-main">
                <Wordmark symbolSize={32.7} version="main" title="Skinorder" />
              </span>
              <span className="bx-wm bx-wm-nav">
                <Wordmark symbolSize={32.7} version="nav" title="Skinorder" />
              </span>
            </div>
            <p className="mono bx-label">
              {name} · {PLAN_LABEL[plan]}
            </p>
            <div className="bx-stripes">
              {STEPS.map((s) => (
                <i key={s.id} className={`step-${s.id}`} />
              ))}
            </div>
          </div>
          <motion.div
            className="bx-face bx-lid"
            style={{ z: -120 }}
            initial={{ rotateX: -90 }}
            animate={{ rotateX: inView ? 16 : -90 }}
            transition={{ duration: 1.1, ease: EASE, delay: 0.15 }}
          >
            <div className="bx-card">
              <p className="mono">Your order card</p>
              <ol>
                {STEPS.map((s) => (
                  <li key={s.id} className={`step-${s.id}`}>
                    <span>{s.n}</span>
                    {s.name}
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        </motion.div>
      </div>
      {!lean && <p className="mono bx-hint">Drag to turn · CSS 3D, no renders</p>}
    </div>
  )
}
