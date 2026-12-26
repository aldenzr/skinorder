import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { BRANDS, PRODUCTS, STEPS, brandById, money, stepById, type Product } from '../data/catalog'
import { SectionHead } from '../components/SectionHead'
import { Img, isSquat } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { Arrow, Close, Plus } from '../components/icons'
import { useStore } from '../state/store'
import './Shop.css'

/** 04 · Shop by step: filter by step and brand, add or open a quick view. */
export function Shop() {
  const { shop, setShop } = useStore()
  const [quick, setQuick] = useState<Product | null>(null)
  const list = PRODUCTS.filter((p) => (shop.step === 'all' || p.step === shop.step) && (shop.brand === 'all' || p.brand === shop.brand))
  const count = (step: string) => PRODUCTS.filter((p) => (step === 'all' || p.step === step) && (shop.brand === 'all' || p.brand === shop.brand)).length
  const filtered = shop.step !== 'all' || shop.brand !== 'all'

  return (
    <section id="shop" className="sec" aria-labelledby="shop-title">
      <div className="wrap">
        <SectionHead
          n="04"
          label="Shop by step"
          id="shop-title"
          title={['Shop by step,', <em key="e">not by shelf.</em>]}
          aside={<p>Eight products from five brands, sorted by where they go in your routine. Real names, real sizes, the brands' own prices.</p>}
        />

        <div className="shop-bar">
          <LayoutGroup id="shop-steps">
            <div className="shop-steps" role="group" aria-label="Filter by step">
              {[{ id: 'all', name: 'All' }, ...STEPS].map((s) => {
                const on = shop.step === s.id
                return (
                  <button
                    key={s.id}
                    className={'shop-pill' + (s.id !== 'all' ? ` step-${s.id}` : '')}
                    aria-pressed={on}
                    onClick={() => setShop({ ...shop, step: s.id as typeof shop.step })}
                  >
                    {on && <motion.span layoutId="shop-pill-bg" className="shop-pill-bg" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                    <span className="shop-pill-in">
                      {s.id !== 'all' && <i className="shop-pill-dot" />}
                      {s.name}
                      <span className="mono">{count(s.id)}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </LayoutGroup>
          <div className="shop-right">
            <label className="shop-select">
              <span className="sr-only">Filter by brand</span>
              <select value={shop.brand} onChange={(e) => setShop({ ...shop, brand: e.target.value as typeof shop.brand })}>
                <option value="all">All brands</option>
                {BRANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <AnimatePresence>
              {filtered && (
                <motion.button
                  className="shop-clear"
                  onClick={() => setShop({ step: 'all', brand: 'all' })}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                >
                  Clear
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {list.length} {list.length === 1 ? 'product' : 'products'} shown
        </p>

        <motion.ul className="shop-grid" layout>
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((p, n) => (
              <Card key={p.id} p={p} n={n} onQuick={() => setQuick(p)} />
            ))}
          </AnimatePresence>
        </motion.ul>
        {list.length === 0 && (
          <div className="shop-empty">
            <p className="serif">Nothing on this shelf yet.</p>
            <p className="muted">
              {brandById(shop.brand as never)?.name} doesn't have a {shop.step !== 'all' ? stepById(shop.step).name.toLowerCase() : ''} product in our edit.
            </p>
            <button className="btn-ghost" onClick={() => setShop({ step: 'all', brand: 'all' })}>
              Show everything
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>{quick && <QuickView p={quick} onClose={() => setQuick(null)} />}</AnimatePresence>
    </section>
  )
}

function Card({ p, n, onQuick }: { p: Product; n: number; onQuick: () => void }) {
  const { addProduct } = useStore()
  const [added, setAdded] = useState(false)
  const t = useRef(0)
  const step = stepById(p.step)
  const add = () => {
    addProduct(p.id)
    setAdded(true)
    window.clearTimeout(t.current)
    t.current = window.setTimeout(() => setAdded(false), 1600)
  }
  useEffect(() => () => window.clearTimeout(t.current), [])

  return (
    <motion.li
      layout
      className={`card step-${p.step}`}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.25 } }}
      transition={{ delay: (n % 4) * 0.06, duration: 0.7, ease: EASE }}
    >
      <button className="card-tile" onClick={onQuick} aria-label={`Quick view: ${brandById(p.brand).name} ${p.name}`}>
        <span className="mono card-step">
          0{step.n} · {step.name}
        </span>
        <span className="card-img">
          <Img k={p.img} sizes="(max-width: 600px) 45vw, 260px" alt="" />
        </span>
        <span className="card-quick">Quick view</span>
      </button>
      <div className="card-body">
        <p className="mono card-brand">{brandById(p.brand).name}</p>
        <h3 className="card-name">{p.name}</h3>
        <p className="card-quote">{p.quote}</p>
        <div className="card-foot">
          <p>
            <b>{money(p.price)}</b> <span className="muted">· {p.size}</span>
          </p>
          <button className={'card-add' + (added ? ' is-added' : '')} onClick={add} aria-label={`Add ${p.name} to cart`}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={String(added)} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.18 }}>
                {added ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 7.5l3 3 6-7" />
                  </svg>
                ) : (
                  <Plus />
                )}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>
    </motion.li>
  )
}

/** Box of the product image on the card that opened the quick view; the bottle flies from it. */
export type FlyFrom = { left: number; top: number; width: number; height: number; src?: string }

const FLY = [0.65, 0, 0.35, 1] as const
/** the bottle's glide: eases off the shelf and settles softly, one continuous curve */
const GLIDE = [0.45, 0, 0.15, 1] as const

const ARC_REST = 'perspective(900px) translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg) rotate(0deg)'
/** the top of the arc: a lift above the straight path plus a gentle tilt (dir -1 on the way out, 1 on the way back) */
function arc(f: { y: number; s: number }, narrow: boolean, dir: number) {
  const lift = ((narrow ? 80 : 120) + Math.max(0, f.y) / 2) / ((1 + f.s) / 2) // in the layer's own, scaled space
  return `perspective(900px) translate3d(0px, ${-lift}px, 0px) rotateX(6deg) rotateY(${dir * 14}deg) rotate(${dir * 8}deg)`
}

export function QuickView({ p, onClose, from }: { p: Product; onClose: () => void; from?: FlyFrom }) {
  const { addProduct, openConsult } = useStore()
  const box = useRef<HTMLDivElement>(null)
  // flight from the shelf card to the image slot in this dialog
  const [fly, setFly] = useState<{ x: number; y: number; s: number } | null>(null)
  const [landed, setLanded] = useState(!from)
  useLayoutEffect(() => {
    if (!from) return
    const t = box.current?.querySelector('.qv-media img')?.getBoundingClientRect()
    if (!t || !t.width || !from.width) return setLanded(true)
    setFly({ x: t.left + t.width / 2 - (from.left + from.width / 2), y: t.top + t.height / 2 - (from.top + from.height / 2), s: t.width / from.width })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 800px)').matches
  const iris = narrow ? '50% 22%' : '24% 50%'
  const [added, setAdded] = useState(false)
  const step = stepById(p.step)
  const brand = brandById(p.brand)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    box.current?.focus()
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && box.current) {
        const f = box.current.querySelectorAll<HTMLElement>('button, a[href]')
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) (last.focus(), e.preventDefault())
        else if (!e.shiftKey && document.activeElement === last) (first.focus(), e.preventDefault())
      }
    }
    window.addEventListener('keydown', on)
    return () => {
      window.removeEventListener('keydown', on)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [onClose])

  return (
    <>
    <motion.div className="qv-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: from ? 0.5 : undefined } }} onClick={onClose}>
      <motion.div
        ref={box}
        className={`qv step-${p.step}` + (from ? ' is-fly' : '')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qv-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        {...(from
          ? {
              // the dialog opens like an iris from where the bottle lands
              initial: { clipPath: `circle(0% at ${iris})` },
              animate: { clipPath: `circle(150% at ${iris})` },
              exit: { clipPath: `circle(0% at ${iris})`, transition: { duration: 0.55, ease: FLY } },
              transition: { duration: 0.9, ease: FLY, delay: 0.12 },
            }
          : {
              initial: { opacity: 0, y: 40, scale: 0.98 },
              animate: { opacity: 1, y: 0, scale: 1 },
              exit: { opacity: 0, y: 24, scale: 0.98, transition: { duration: 0.25 } },
              transition: { duration: 0.55, ease: EASE },
            })}
      >
        <div className="qv-media">
          {from && (
            <motion.span
              className="qv-bloom"
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.3 }}
              animate={{ opacity: [0, 1, 0], scale: [0.3, 1, 1.45] }}
              transition={{ delay: 0.85, duration: 1.3, ease: EASE }}
            />
          )}
          <motion.div
            {...(from
              ? { initial: false, animate: { opacity: landed ? 1 : 0 }, exit: { opacity: 0, transition: { duration: 0 } }, transition: { duration: 0 } }
              : { initial: { y: -30, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { delay: 0.15, type: 'spring', stiffness: 160, damping: 18 } })}
          >
            <Img k={p.img} sizes="(max-width: 800px) 60vw, 320px" alt={`${brand.name} ${p.name}`} loading="eager" className={isSquat(p.img) ? 'is-squat' : undefined} />
          </motion.div>
        </div>
        <div className="qv-body">
          <button className="qv-close round-btn" onClick={onClose} aria-label="Close quick view">
            <Close />
          </button>
          <p className="qv-kicker">Skin routine system</p>
          <span className="qv-num" aria-hidden="true">
            {String(step.n).padStart(2, '0')}
          </span>
          <i className="qv-rule" aria-hidden="true" />
          <h3 id="qv-title" className="serif qv-name">
            {p.name}
          </h3>
          <p className="qv-desc">{p.quote}.</p>
          <div className="qv-row">
            <p className="qv-routine">
              Step {step.n} of 4 · {p.slot ? (p.slot === 'am' ? 'Morning' : 'Night') : step.when}
            </p>
            <p className="qv-meta">
              {p.size} · <b>{money(p.price)}</b>
            </p>
          </div>
          <div className="qv-actions">
            <button
              className="btn"
              onClick={() => {
                addProduct(p.id)
                setAdded(true)
              }}
            >
              {added ? (
                'Added to cart'
              ) : (
                <span>
                  Add to cart<span className="qv-btn-more"> · {money(p.price)}</span>
                </span>
              )}
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                onClose()
                openConsult(p.concern ? { concern: p.concern, product: p.id } : { product: p.id })
              }}
            >
              Build a routine
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
    {from && fly && (
      // the bottle itself: lifts off the shelf, arcs over with a gentle turn, and lands in the dialog.
      // The outer layer glides (position and scale), the inner one adds the arc and the turn; both
      // animate a single transform, so the browser runs them on the compositor, clear of the main thread.
      <motion.div
        className="qv-fly"
        aria-hidden="true"
        style={{ left: from.left, top: from.top, width: from.width, height: from.height, visibility: landed ? 'hidden' : 'visible', ['--fs' as string]: fly.s }}
        initial={{ transform: 'translate3d(0px, 0px, 0px) scale(1)' }}
        animate={{ transform: `translate3d(${fly.x}px, ${fly.y}px, 0px) scale(${fly.s})` }}
        transition={{ duration: 1, ease: GLIDE }}
        onAnimationComplete={() => setLanded(true)}
        exit={{
          transform: 'translate3d(0px, 0px, 0px) scale(1)',
          visibility: 'visible',
          transition: { duration: 0.8, ease: GLIDE, visibility: { duration: 0 } },
        }}
      >
        <motion.div
          className="qv-fly-arc"
          initial={{ transform: ARC_REST }}
          animate={{ transform: [ARC_REST, arc(fly, narrow, -1), ARC_REST] }}
          transition={{ duration: 1, ease: ['easeOut', 'easeIn'] }}
          exit={{ transform: [ARC_REST, arc(fly, narrow, 1), ARC_REST], transition: { duration: 0.8, ease: ['easeOut', 'easeIn'] } }}
        >
          {from.src && <img className="qv-fly-base" src={from.src} alt="" draggable={false} />}
          <Img k={p.img} sizes="320px" alt="" loading="eager" />
        </motion.div>
      </motion.div>
    )}
    </>
  )
}
