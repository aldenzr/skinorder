import { AnimatePresence, motion } from 'motion/react'
import { BRANDS, CONCERNS, PRODUCTS, brandById, buildRoutine, money, routineSummary, type ConcernId, type Daypart } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'
import { Label, TINT } from './Sections3'

/* ── 02 · Your routine: morning and night, follows the hero's concern pick ───── */
function Day({ part, concern }: { part: Daypart; concern: ConcernId }) {
  const steps = buildRoutine(concern, part).filter((s) => s.product)
  return (
    <div className={'oy-day oy-' + part}>
      <p className="oy-k">
        {part === 'am' ? 'Morning' : 'Night'} · {steps.length} steps
      </p>
      <ol className="oy-list">
        {steps.map((s, n) => {
          const p = s.product!
          return (
            <motion.li
              key={s.step.id}
              initial={{ opacity: 0, x: part === 'am' ? -40 : 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.8, delay: n * 0.09, ease: EASE }}
            >
              <span className="oy-thumb" style={{ background: TINT[s.step.id] }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={p.id}
                    className="oy-thumb-in"
                    initial={{ y: -40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 30, opacity: 0, transition: { duration: 0.25 } }}
                    transition={{ type: 'spring', stiffness: 170, damping: 16 }}
                  >
                    <Img k={p.img} sizes="64px" alt="" />
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="oy-step">
                0{s.step.n} {s.step.name}
              </span>
              <span className="oy-name">
                {brandById(p.brand).name} <b>{p.short}</b>
              </span>
              <span className="oy-price">{money(p.price)}</span>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}

export function YourRoutine() {
  const { picked, setPicked, addRoutine, setCartOpen } = useStore()
  const concern: ConcernId = picked ?? 'breakouts'
  const name = CONCERNS.find((c) => c.id === concern)!.name
  const sum = routineSummary(concern, 'both')
  return (
    <section className="o-sec oy" id="routine" aria-labelledby="oy-title">
      <Label>Your routine · {name}</Label>
      <h2 id="oy-title" className="sr-only">
        Your morning and night routine
      </h2>
      <ConcernPicker
        value={concern}
        onChange={setPicked}
        label="Pick your skin concern"
        className="oy-pick"
        chipClass="o-mini oy-chip"
      />
      <div className="oy-days">
        <Day part="am" concern={concern} />
        <Day part="pm" concern={concern} />
      </div>
      <p className="o-sub oy-sum" aria-live="polite">
        {sum.count} products from {sum.brands} brands · {money(sum.total)} · in a Skinorder routine box {money(sum.box)}
      </p>
      <div className="oy-cta">
        <button
          className="o-pill o-pill-dark"
          onClick={() => {
            addRoutine(concern, 'both')
            setCartOpen(true)
          }}
        >
          Add my routine
        </button>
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
