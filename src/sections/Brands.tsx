import { useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { BRANDS, PRODUCTS, money, stepById } from '../data/catalog'
import { SectionHead } from '../components/SectionHead'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { Arrow } from '../components/icons'
import { useStore } from '../state/store'
import './Brands.css'

/** Why each brand is on our shelf: one plain line per brand, no claims beyond their own positioning. */
const ROLE: Record<string, string> = {
  krave: 'Our one cleanser, for every routine.',
  paulas: 'Two treatments: one for breakouts, one for dullness.',
  byoma: 'A hydrating serum and the morning gel cream.',
  drjart: 'A soothing serum for redness and the night cream.',
  supergoop: 'The last step of every morning.',
}

/** 05 · Five brands: tabbed, one brand at a time. */
export function Brands() {
  const [i, setI] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const { setShop } = useStore()
  const b = BRANDS[i]
  const items = PRODUCTS.filter((p) => p.brand === b.id)

  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = (i + d + BRANDS.length) % BRANDS.length
    setI(n)
    tabs.current[n]?.focus()
  }
  const shopBrand = () => {
    setShop({ step: 'all', brand: b.id })
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="brands" className="sec br-sec" aria-labelledby="br-title">
      <div className="wrap">
        <SectionHead
          n="05"
          label="The brands"
          id="br-title"
          title={['Five brands.', <em key="e">Each one earns its place.</em>]}
          aside={<p>We don't stock whole catalogues. From each brand we take the one or two products that do a single step well.</p>}
        />

        <LayoutGroup id="br">
          <div className="br-tabs" role="tablist" aria-label="Brands">
            {BRANDS.map((x, n) => (
              <button
                key={x.id}
                ref={(el) => {
                  tabs.current[n] = el
                }}
                role="tab"
                id={`br-tab-${x.id}`}
                aria-selected={n === i}
                aria-controls="br-panel"
                tabIndex={n === i ? 0 : -1}
                onClick={() => setI(n)}
                onKeyDown={onKey}
              >
                {x.name}
                {n === i && <motion.span layoutId="br-underline" className="br-underline" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
              </button>
            ))}
          </div>
        </LayoutGroup>

        <div id="br-panel" role="tabpanel" aria-labelledby={`br-tab-${b.id}`} className="br-panel">
          <div className={`br-stage step-${items[0].step}`}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={b.id} className="br-stage-in" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
                {items.map((p, n) => (
                  <motion.div
                    key={p.id}
                    className={`br-prod step-${p.step}`}
                    initial={{ y: 60, opacity: 0, rotate: n ? 6 : -4 }}
                    animate={{ y: 0, opacity: 1, rotate: items.length > 1 ? (n ? 5 : -4) : 0 }}
                    transition={{ delay: 0.08 + n * 0.1, type: 'spring', stiffness: 140, damping: 18 }}
                  >
                    <Img k={p.img} sizes="(max-width: 900px) 40vw, 300px" alt={p.name} />
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
            <span className="mono br-stage-k">
              {items.length} of 8 on our shelf
            </span>
          </div>

          <div className="br-info">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={b.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }}>
                <h3 className="br-name">{b.name}</h3>
                <p className="br-line">{b.line}</p>
                <p className="br-role">{ROLE[b.id]}</p>
                <ul className="br-list">
                  {items.map((p) => {
                    const s = stepById(p.step)
                    return (
                      <li key={p.id} className={`step-${p.step}`}>
                        <span className="br-list-step mono">
                          0{s.n} {s.name}
                        </span>
                        <span className="br-list-name">{p.name}</span>
                        <span className="br-list-price">
                          {p.size} · {money(p.price)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
                <a className="br-site" href={b.site} target="_blank" rel="noreferrer">
                  {b.site.replace(/^https?:\/\/(www\.)?/, '')} ↗
                </a>
              </motion.div>
            </AnimatePresence>
            <button className="br-circle" onClick={shopBrand}>
              <span>
                Shop
                <br />
                {b.name}
              </span>
              <Arrow />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
