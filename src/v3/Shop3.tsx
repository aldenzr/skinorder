import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { PRODUCTS, STEPS, money, stepById, type Product, type StepId } from '../data/catalog'
import { QuickView, type FlyFrom } from '../sections/Shop'
import { Img, isSquat } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'
import './shop3.css'

/* ── Shop ───────────────────────────────────────────────────────────────────────
   The line: eight matching tiles in a horizontal carousel, filterable by step,
   in Skinorder's own type and controls (Figtree, pill buttons, 18px cards).
   Uses the existing catalogue, Bag (addProduct) and Quick view. */

type Filter = StepId | 'all'

/** Where the product sits inside a tile: the image's box, fitted to the cut-out's shape (for the Quick view flight). */
function imageBox(card: HTMLElement): FlyFrom | undefined {
  const im = card.querySelector('img')
  if (!im) return
  const r = im.getBoundingClientRect()
  const ar = (im.naturalWidth || im.width) / (im.naturalHeight || im.height) || 1
  const fw = r.width / r.height > ar ? r.height * ar : r.width
  const fh = r.width / r.height > ar ? r.height : r.width / ar
  // the tile's already-loaded image travels with the flight, so the bottle never blanks while the larger file loads
  return { left: r.left + (r.width - fw) / 2, top: r.top + (r.height - fh) / 2, width: fw, height: fh, src: im.currentSrc || im.src }
}

export function Shelf3() {
  const { shop, setShop, addProduct } = useStore()
  const still = !!useReducedMotion()
  const [qv, setQv] = useState<{ p: Product; from?: FlyFrom } | null>(null)
  // the tile stays empty until the bottle has flown back into it, so it is never shown twice
  const [out, setOut] = useState<string | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const list = PRODUCTS.filter((p) => shop.step === 'all' || p.step === shop.step)

  const add = (p: Product) => {
    addProduct(p.id)
    setAdded(p.id)
    window.setTimeout(() => setAdded((x) => (x === p.id ? null : x)), 1600)
  }
  const open = (p: Product, el?: HTMLElement) => {
    setOut(p.id)
    setQv({ p, from: el && !still ? imageBox(el) : undefined })
  }
  /* the line is a carousel: four in view on desktop, the rest a scroll (or swipe) away */
  const track = useRef<HTMLUListElement>(null)
  const [ends, setEnds] = useState({ start: true, end: true })
  const measure = useCallback(() => {
    const el = track.current
    if (!el) return
    setEnds({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 })
  }, [])
  useEffect(() => {
    const el = track.current
    if (!el) return
    el.scrollTo({ left: 0 })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [shop.step, measure])
  const slide = (d: number) => {
    const el = track.current
    if (!el) return
    el.scrollBy({ left: d * el.clientWidth, behavior: still ? 'auto' : 'smooth' })
  }
  const filters: { id: Filter; name: string }[] = [{ id: 'all', name: 'All steps' }, ...STEPS.map((s) => ({ id: s.id, name: s.name }))]

  return (
    <section className="o-sec sp" id="shelf" aria-labelledby="sp-title">
      <div className="sp-in">
        <div className="sp-line">
          <div className="sp-line-head">
            <div className="sp-title">
              <h2 id="sp-title" className="o-h2 sp-h2">
                The line
              </h2>
              <p className="sp-desc">Eight essentials, thoughtfully made for your daily routine.</p>
            </div>
            <div className="sp-filter" role="group" aria-label="Filter the line by step">
              {filters.map((f) => (
                <button key={f.id} type="button" className="o-mini sp-chip" aria-pressed={shop.step === f.id} onClick={() => setShop({ step: f.id, brand: 'all' })}>
                  {f.name}
                </button>
              ))}
            </div>
            <div className="sp-arrows">
              <button type="button" className="sp-arrow" onClick={() => slide(-1)} disabled={ends.start} aria-label="Previous products">
                ←
              </button>
              <button type="button" className="sp-arrow" onClick={() => slide(1)} disabled={ends.end} aria-label="Next products">
                →
              </button>
            </div>
          </div>

          <ul className="sp-grid" ref={track} onScroll={measure}>
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((p) => (
                <motion.li key={p.id} layout={!still} className="sp-item" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                  <button
                    type="button"
                    className={'sp-tile' + (isSquat(p.img) ? ' is-squat' : '') + (qv?.p.id === p.id || out === p.id ? ' is-out' : '')}
                    onClick={(e) => open(p, e.currentTarget)}
                    aria-label={`${p.name}, ${money(p.price)}. Quick view`}
                  >
                    <span className="sp-tile-img">
                      <span className="sp-obj">
                        <Img k={p.img} sizes="(max-width: 800px) 60vw, 200px" alt="" />
                      </span>
                    </span>
                    <span className="sp-tile-view" aria-hidden>
                      Quick view
                    </span>
                  </button>
                  <div className="sp-meta">
                    <div>
                      <p className="sp-name">{p.name}</p>
                      <p className="sp-price">
                        {money(p.price)} <span>· {stepById(p.step).name}</span>
                      </p>
                    </div>
                    <button type="button" className={'o-mini sp-add' + (added === p.id ? ' is-added' : '')} onClick={() => add(p)} aria-label={`Add ${p.name} to bag`}>
                      {added === p.id ? 'Added' : 'Add'}
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>

      </div>

      {createPortal(<AnimatePresence onExitComplete={() => setOut(null)}>{qv && <QuickView key={qv.p.id} p={qv.p} from={qv.from} onClose={() => setQv(null)} />}</AnimatePresence>, document.body)}
    </section>
  )
}
