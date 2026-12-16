import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore, linePrice, type CartLine } from '../state/store'
import { CONCERNS, FREE_SHIPPING, PLAN_LABEL, brandById, money, productById, routineSummary } from '../data/catalog'
import { Img } from '../lib/Img'
import { Close, Minus, Plus, Arrow } from './icons'
import { PackBox, packTime } from './PackBox'
import './CartDrawer.css'

const EASE = [0.22, 1, 0.36, 1] as const

export function CartDrawer() {
  const { cartOpen, setCartOpen, lines, subtotal, setQty, remove, count, openConsult } = useStore()
  const [done, setDone] = useState(false)
  // what goes in the box: every product image in the order, routines unpacked
  const packed = useRef<string[]>([])
  const checkout = () => {
    packed.current = lines.flatMap((l) => (l.kind === 'product' ? [productById(l.productId).img] : routineSummary(l.concern, l.plan, l.fit).products.map((p) => p.img)))
    packed.current = [...new Set(packed.current)]
    setDone(true)
  }
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!cartOpen) return
    setDone(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setCartOpen(false)
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => panel.current?.focus(), 50)
    return () => {
      window.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
      clearTimeout(t)
    }
  }, [cartOpen, setCartOpen])

  const toFree = Math.max(0, FREE_SHIPPING - subtotal)
  const pct = Math.min(1, subtotal / FREE_SHIPPING)

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div className="cart-root" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="cart-scrim" onClick={() => setCartOpen(false)} />
          <motion.aside
            ref={panel}
            tabIndex={-1}
            className="cart"
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div className="cart-head">
              <h2 className="serif">
                Your cart <span className="cart-count">{count}</span>
              </h2>
              <button className="cart-x" onClick={() => setCartOpen(false)} aria-label="Close cart">
                <Close />
              </button>
            </div>

            <div className="cart-ship">
              <p>{toFree > 0 ? <>Add {money(Math.round(toFree * 100) / 100)} for free shipping</> : <>Free shipping unlocked</>}</p>
              <div className="cart-bar">
                <motion.span animate={{ scaleX: pct }} transition={{ duration: 0.6, ease: EASE }} />
              </div>
              <p className="cart-demo mono">Demo offer</p>
            </div>

            {done ? (
              <div className="cart-done">
                <PackBox keys={packed.current} />
                <motion.div
                  className="cart-done-copy"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: packTime(packed.current.length), ease: EASE }}
                >
                <p className="serif">Thank you.</p>
                <p className="muted">
                  This is a concept store, so nothing was charged or shipped. In a real Skinorder, your routine would now be packed in step order.
                </p>
                <button className="btn" onClick={() => setCartOpen(false)}>
                  Back to the shop{' '}
                  <span className="btn-dot">
                    <Arrow />
                  </span>
                </button>
                </motion.div>
              </div>
            ) : lines.length === 0 ? (
              <div className="cart-empty">
                <p className="serif">Nothing here yet.</p>
                <p className="muted">Answer four quick questions and we'll put the whole routine together for you.</p>
                <button className="btn" onClick={() => openConsult()}>
                  Find my routine{' '}
                  <span className="btn-dot">
                    <Arrow />
                  </span>
                </button>
              </div>
            ) : (
              <>
                <ul className="cart-lines">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li
                        key={l.key}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
                        transition={{ duration: 0.45, ease: EASE }}
                      >
                        <Line l={l} setQty={setQty} remove={remove} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="cart-foot">
                  <div className="cart-sum">
                    <span>Subtotal</span>
                    <span>{money(subtotal)}</span>
                  </div>
                  <p className="muted cart-note">Prices are the brands' own list prices. Routine box pricing is a demo concept.</p>
                  <button className="btn cart-checkout" onClick={checkout}>
                    Checkout (demo){' '}
                    <span className="btn-dot">
                      <Arrow />
                    </span>
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Line({ l, setQty, remove }: { l: CartLine; setQty: (k: string, q: number) => void; remove: (k: string) => void }) {
  const price = linePrice(l)
  if (l.kind === 'product') {
    const p = productById(l.productId)
    return (
      <div className="line">
        <div className={`line-thumb step-${p.step}`}>
          <Img k={p.img} sizes="64px" alt="" />
        </div>
        <div className="line-body">
          <p className="mono line-brand">{brandById(p.brand).name}</p>
          <p className="line-name">{p.name}</p>
          <p className="muted line-meta">{p.size}</p>
          <Qty l={l} setQty={setQty} remove={remove} />
        </div>
        <p className="line-price">{money(Math.round(price * l.qty * 100) / 100)}</p>
      </div>
    )
  }
  const s = routineSummary(l.concern, l.plan, l.fit)
  const name = CONCERNS.find((c) => c.id === l.concern)!.name
  return (
    <div className="line line-routine">
      <div className="line-box">
        {s.products.slice(0, 5).map((p) => (
          <span key={p.id} className={`step-${p.step}`}>
            <Img k={p.img} sizes="28px" alt="" />
          </span>
        ))}
      </div>
      <div className="line-body">
        <p className="mono line-brand">Skinorder routine box · demo</p>
        <p className="line-name">
          {name} routine, {PLAN_LABEL[l.plan ?? 'both']}
        </p>
        <p className="muted line-meta">
          {s.count} products · {s.brands} brands · <s>{money(s.total)}</s>
        </p>
        {(l.fit || l.weeks) && (
          <p className="muted line-meta">
            {[l.fit && (l.fit === 'rich' ? 'Richer cream for tight skin' : 'Light gel for shiny skin'), l.weeks && `Refills every ${l.weeks} weeks`].filter(Boolean).join(' · ')}
          </p>
        )}
        <Qty l={l} setQty={setQty} remove={remove} />
      </div>
      <p className="line-price">{money(Math.round(price * l.qty * 100) / 100)}</p>
    </div>
  )
}

function Qty({ l, setQty, remove }: { l: CartLine; setQty: (k: string, q: number) => void; remove: (k: string) => void }) {
  return (
    <div className="qty-row">
      <div className="qty" role="group" aria-label="Quantity">
        <button onClick={() => setQty(l.key, l.qty - 1)} aria-label="Decrease quantity">
          <Minus />
        </button>
        <span aria-live="polite">{l.qty}</span>
        <button onClick={() => setQty(l.key, l.qty + 1)} aria-label="Increase quantity">
          <Plus />
        </button>
      </div>
      <button className="line-remove" onClick={() => remove(l.key)}>
        Remove
      </button>
    </div>
  )
}
