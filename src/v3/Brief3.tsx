import { useEffect, useRef } from 'react'
import { AnimatePresence, animate, motion, useInView, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { BRANDS, CONCERNS, PRODUCTS, brandById, buildRoutine, money, routineSummary, type ConcernId, type Daypart } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'
import { TINT } from './Sections3'

/* ── 02 · Your routine: an editorial plan, follows the hero's concern pick ─────
   Big uppercase title over a row of concern tabs; then a tall photograph for the
   concern with its Treat product on a tinted plate, beside the morning and night
   steps set as numbered indexes; the total and a round "Add my routine" close it. */
const PHOTO: Record<ConcernId, string> = { breakouts: 's/d-skin', dullness: 's/d-glow', dryness: 's/d-profile', redness: 's/d-neck' }

/* faint per-concern colour behind the photograph */
const BLOOM: Record<ConcernId, string> = { breakouts: '#e9e1fb', dullness: '#fbe6d6', dryness: '#dde9fa', redness: '#d9f1e5' }

/* a price that rolls to its new value instead of jumping */
function Money({ v }: { v: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(v)
  const reduce = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const from = last.current
    last.current = v
    if (reduce || from === v) {
      el.textContent = money(v)
      return
    }
    const c = animate(from, v, { duration: 0.9, ease: EASE, onUpdate: (x) => (el.textContent = money(Math.round(x * 100) / 100)) })
    return () => c.stop()
  }, [v, reduce])
  return <span ref={ref}>{money(v)}</span>
}

/* text that slides out and the new text in */
function Swap({ k, children, d = 0 }: { k: string; children: React.ReactNode; d?: number }) {
  return (
    <span className="ry-swap">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={k}
          className="ry-swap-in"
          initial={{ opacity: 0, y: '0.7em' }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.08 + d, ease: EASE } }}
          exit={{ opacity: 0, y: '-0.5em', transition: { duration: 0.25, ease: EASE } }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

const ArrowUR = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
    <path d="M4 10 10 4M5 4h5v5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function Day({ part, concern }: { part: Daypart; concern: ConcernId }) {
  const steps = buildRoutine(concern, part).filter((s) => s.product)
  const list = useRef<HTMLOListElement>(null)
  // a thin rail behind the thumbnails fills as the list scrolls through the screen
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 85%', 'end 55%'] })
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 })
  return (
    <div className={'ry-day ry-' + part}>
      <motion.p
        className="ry-k"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <span className="ry-k-ic" aria-hidden />
        {part === 'am' ? 'Morning' : 'Night'} · {steps.length} steps
        <motion.span
          className="ry-k-line"
          aria-hidden
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 1 }}
          transition={{ duration: 1.2, delay: 0.15, ease: EASE }}
        />
      </motion.p>
      <ol className="ry-list" ref={list}>
        <span className="ry-rail" aria-hidden>
          <motion.span className="ry-rail-fill" style={{ scaleY: fill }} />
        </span>
        {steps.map((s, n) => {
          const p = s.product!
          return (
            <motion.li
              key={s.step.id}
              className="ry-row"
              initial="off"
              whileInView="on"
              viewport={{ once: true, amount: 0.7 }}
              transition={{ staggerChildren: 0.07, delayChildren: n * 0.09 }}
            >
              {/* when this step's product changes, a soft wash of its colour passes over the row */}
              <AnimatePresence initial={false}>
                <motion.span
                  key={p.id}
                  className="ry-wash"
                  style={{ background: TINT[s.step.id] }}
                  initial={{ opacity: 0.9, scaleX: 0 }}
                  animate={{ opacity: [0.9, 0.9, 0], scaleX: [0, 1, 1], transition: { duration: 1.3, times: [0, 0.45, 1], ease: EASE } }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  aria-hidden
                />
              </AnimatePresence>
              <motion.span className="ry-line" aria-hidden variants={{ off: { scaleX: 0 }, on: { scaleX: 1, transition: { duration: 1, ease: EASE } } }} />
              <motion.span
                className="ry-thumb"
                style={{ background: TINT[s.step.id] }}
                variants={{ off: { opacity: 0, scale: 0.8 }, on: { opacity: 1, scale: 1, transition: { duration: 0.7, ease: EASE } } }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={p.id}
                    className="ry-thumb-in"
                    initial={{ rotateY: -90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1, transition: { duration: 0.7, delay: 0.25, ease: EASE } }}
                    exit={{ rotateY: 90, opacity: 0, transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } }}
                  >
                    <Img k={p.img} sizes="64px" alt="" />
                  </motion.span>
                </AnimatePresence>
              </motion.span>
              <motion.span className="ry-what" variants={{ off: { opacity: 0, y: 14 }, on: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}>
                <span className="ry-step">{s.step.name}</span>
                <span className="ry-prod">
                  <Swap k={p.id} d={0.2}>
                    {brandById(p.brand).name} <b>{p.short}</b>
                  </Swap>
                </span>
              </motion.span>
              <motion.span className="ry-price" variants={{ off: { opacity: 0, y: 14 }, on: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}>
                <Swap k={p.id} d={0.26}>
                  {money(p.price)}
                </Swap>
              </motion.span>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}

/* the concern name, letter by letter, rising out of a clipped line */
function Word({ text }: { text: string }) {
  return (
    <span className="ry-word">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text} className="ry-word-in" aria-label={text}>
          {[...text].map((ch, i) => (
            <motion.span
              key={i}
              className="ry-ch"
              aria-hidden
              initial={{ y: '110%' }}
              animate={{ y: 0, transition: { duration: 0.75, delay: 0.12 + i * 0.035, ease: EASE } }}
              exit={{ y: '-110%', transition: { duration: 0.4, delay: i * 0.015, ease: [0.4, 0, 1, 1] } }}
            >
              {ch}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export function YourRoutine() {
  const { picked, setPicked, addRoutine, setCartOpen } = useStore()
  const concern: ConcernId = picked ?? 'breakouts'
  const c = CONCERNS.find((x) => x.id === concern)!
  const name = c.name
  const sum = routineSummary(concern, 'both')
  const ci = CONCERNS.indexOf(c)
  // remember the concern we came from, so its photo stays underneath while the new one wipes in
  const last = useRef(concern)
  const prevRef = useRef<ConcernId | null>(null)
  if (last.current !== concern) {
    prevRef.current = last.current
    last.current = concern
  }
  const prev = prevRef.current
  const fig = useRef<HTMLElement>(null)
  const figIn = useInView(fig, { once: true, amount: 0.3 })
  return (
    <section className="ry" id="routine" aria-labelledby="ry-title">
      <div className="ry-in">
        <header className="ry-head">
          <motion.h2
            id="ry-title"
            className="ry-title"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            <span className="ry-title-a">Your routine</span>{' '}
            <span className="ry-title-b">
              <span aria-hidden>· </span>
              <Word text={name} />
            </span>
          </motion.h2>
          <motion.p
            className="ry-intro"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
          >
            One plan {c.forLine}: thin to thick in the morning, repair at night. Every step from a brand we trust.
          </motion.p>
        </header>

        <ConcernPicker
          value={concern}
          onChange={setPicked}
          label="Pick your skin concern"
          className="ry-tabs"
          chipClass="ry-tab"
          renderChip={(x, sel) => (
            <>
              {sel && <motion.span layoutId="ry-tab-bar" className="ry-tab-bar" transition={{ duration: 0.6, ease: EASE }} aria-hidden />}
              <span className="ry-tab-n">0{CONCERNS.indexOf(x) + 1}</span>
              {x.name}
            </>
          )}
        />

        <div className="ry-body">
          <motion.figure ref={fig} className="ry-fig" initial="off" whileInView="on" viewport={{ once: true, amount: 0.3 }}>
            <AnimatePresence initial={false}>
              <motion.span
                key={concern}
                className="ry-bloom"
                style={{ background: `radial-gradient(closest-side, ${BLOOM[concern]}, rgba(255,255,255,0))` }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 1.2, ease: EASE } }}
                exit={{ opacity: 0, transition: { duration: 1.2, ease: EASE } }}
                aria-hidden
              />
            </AnimatePresence>
            <div className={'ry-photo' + (figIn ? ' is-in' : '')}>
              {/* all four photographs stay loaded and stacked; the new one wipes up over the last and settles from a slight zoom */}
              {CONCERNS.map((x) => {
                const on = x.id === concern
                const was = x.id === prev
                return (
                  <div key={x.id} className={'ry-photo-in' + (on ? ' is-on' : was ? ' is-was' : '')}>
                    <Img k={PHOTO[x.id]} sizes="(max-width: 800px) 92vw, 360px" alt="" />
                  </div>
                )
              })}
            </div>
            <motion.figcaption
              className="ry-cap"
              variants={{ off: { opacity: 0, y: 10 }, on: { opacity: 1, y: 0, transition: { duration: 0.8, delay: 0.6, ease: EASE } } }}
            >
              <span className="ry-cap-n">0{ci + 1} / 0{CONCERNS.length}</span>
              <span className="ry-swap">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={concern}
                    className="ry-swap-in"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.3, ease: EASE } }}
                    exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
                  >
                    {name} — {c.forLine}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.figcaption>
          </motion.figure>

          <div className="ry-plan">
            <div className="ry-days">
              <Day part="am" concern={concern} />
              <Day part="pm" concern={concern} />
            </div>
          </div>
        </div>

        <footer className="ry-foot">
          <p className="ry-sum" aria-live="polite">
            {sum.count} products from {sum.brands} brands · {money(sum.total)} · in a Skinorder routine box {money(sum.box)}
          </p>
          <p className="ry-total">
            <span className="ry-total-k">Routine total</span>
            <span className="ry-total-v">
              <Money v={sum.total} />
            </span>
          </p>
          <button
            className="ry-add"
            onClick={() => {
              addRoutine(concern, 'both')
              setCartOpen(true)
            }}
          >
            <span>
              Add my
              <br />
              routine
            </span>
            <ArrowUR />
          </button>
        </footer>
      </div>
    </section>
  )
}

/* ── 05 · Five brands, picked by hand ───── */
export function BrandRows() {
  const { setShop } = useStore()
  const shopBrand = (id: (typeof BRANDS)[number]['id']) => {
    setShop({ step: 'all', brand: id })
    document.getElementById('shelf')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <div className="ob" id="brands">
      <h3 className="o-fine ob-k">Five brands, picked by hand</h3>
      <ul className="ob-list">
        {BRANDS.map((b, n) => {
          const items = PRODUCTS.filter((p) => p.brand === b.id).length
          return (
            <motion.li
              key={b.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.8, delay: n * 0.06, ease: EASE }}
            >
              <a href={b.site} target="_blank" rel="noreferrer" className="o-pill o-pill-line os-brand">
                {b.name} <span aria-hidden>↗</span>
                <span className="sr-only">(official site, opens in a new tab)</span>
              </a>
              <p className="ob-line">{b.line}</p>
              <span className="ob-n">{items} on our shelf</span>
              <button className="o-mini" onClick={() => shopBrand(b.id)} aria-label={`Shop by brand: ${b.name}`}>
                Shop by brand
              </button>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
