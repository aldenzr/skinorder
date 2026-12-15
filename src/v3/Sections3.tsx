import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { CONCERNS, PRODUCTS, STEPS, brandById, money, stepById, type Product, type StepId } from '../data/catalog'
import { QuickView, type FlyFrom } from '../sections/Shop'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'
import { createPortal } from 'react-dom'

/* ── shared bits ─────────────────────────────────────────── */
export function Label({ children }: { children: React.ReactNode }) {
  return (
    <motion.p className="o-label" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.8 }} transition={{ duration: 0.7, ease: EASE }}>
      {children}
    </motion.p>
  )
}

/** Centred statement that rises in line by line. */
export function Say({ id, children, className = '' }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.h2
      id={id}
      className={'o-h2 ' + className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 1, ease: EASE }}
    >
      {children}
    </motion.h2>
  )
}

export const TINT: Record<StepId, string> = {
  cleanse: 'linear-gradient(160deg, #f3fbf7 0%, #d7f1e6 55%, #e9e4fb 100%)',
  treat: 'linear-gradient(160deg, #f7f3ff 0%, #e2d9fb 55%, #fbe3ef 100%)',
  hydrate: 'linear-gradient(160deg, #f3f8ff 0%, #d8e6fa 55%, #e4f6f4 100%)',
  protect: 'linear-gradient(160deg, #fff8f1 0%, #fbe5d4 55%, #fdeef3 100%)',
}

/* ── Nº 03 · How it works ───── */
const ROWS: Record<StepId, { tag: string; p: Product }[]> = {
  cleanse: [{ tag: 'Morning and night', p: PRODUCTS.find((p) => p.id === 'krave-matcha')! }],
  treat: CONCERNS.map((c) => ({ tag: 'For ' + c.name.toLowerCase(), p: PRODUCTS.find((p) => p.step === 'treat' && p.concern === c.id)! })),
  hydrate: [
    { tag: 'Morning', p: PRODUCTS.find((p) => p.id === 'byoma-gel')! },
    { tag: 'Night', p: PRODUCTS.find((p) => p.id === 'drjart-ceramidin')! },
  ],
  protect: [{ tag: 'Every morning', p: PRODUCTS.find((p) => p.id === 'sg-unseen')! }],
}
const SIDE: Record<StepId, [string, string, string]> = {
  cleanse: ['s/tex-gel', 's/d-arm', 'Gel cleanser texture'],
  treat: ['s/tex-serum', 's/d-skin', 'Serum drop'],
  hydrate: ['s/tex-cream', 's/d-neck', 'Cream texture'],
  protect: ['s/tex-lotion', 's/d-glow', 'Sunscreen lotion'],
}

export function Order() {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  const { addProduct, picked } = useStore()
  const [added, setAdded] = useState<string | null>(null)
  const s = STEPS[i]
  const hover = useRef(0)
  useEffect(() => () => window.clearTimeout(hover.current), [])

  // plays by itself while on screen; pauses while the cursor rests on the card
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { amount: 0.35 })
  const [hold, setHold] = useState(false)
  const auto = inView && !hold && !reduce
  const DUR = 4500
  useEffect(() => {
    if (!auto) return
    const t = window.setTimeout(() => setI((n) => (n + 1) % STEPS.length), DUR)
    return () => window.clearTimeout(t)
  }, [auto, i])
  const go = (n: number) => {
    const m = (n + STEPS.length) % STEPS.length
    setI(m)
  }

  // the card leans toward the pointer; the fanned images sit at different depths
  const card = useRef<HTMLDivElement>(null)
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const spring = { stiffness: 160, damping: 18, mass: 0.6 }
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), spring)
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), spring)
  const tilt = !reduce
  const onMove = (e: React.PointerEvent) => {
    if (!tilt || e.pointerType !== 'mouse') return
    const r = card.current!.getBoundingClientRect()
    px.set((e.clientX - r.left) / r.width - 0.5)
    py.set((e.clientY - r.top) / r.height - 0.5)
  }
  const onLeave = () => {
    px.set(0)
    py.set(0)
  }

  const rows = ROWS[s.id]
  const hero = s.id === 'treat' ? (rows.find((r) => r.p.concern === picked) ?? rows[0]).p : rows[0].p

  return (
    <section className="o-sec oo" id="order" aria-labelledby="oo-title">
      <div className="oo-how" ref={box}>
        <Label>How it works</Label>
        <Say id="oo-title">Skinorder is a routine store. We choose the products, you apply them in order</Say>

        <div className="oo-steps" role="tablist" aria-label="The four steps">
          {STEPS.map((x, n) => (
            <div key={x.id} className={'oo-step' + (n === i ? ' is-on' : '') + (n < i ? ' is-done' : '')}>
              <button
                role="tab"
                id={'oo-tab-' + x.id}
                aria-selected={n === i}
                aria-controls="oo-card"
                tabIndex={n === i ? 0 : -1}
                onClick={() => go(n)}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'mouse') return
                  window.clearTimeout(hover.current)
                  hover.current = window.setTimeout(() => go(n), 140)
                }}
                onPointerLeave={() => window.clearTimeout(hover.current)}
                onKeyDown={(e) => {
                  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
                  if (!d) return
                  const m = (i + d + STEPS.length) % STEPS.length
                  go(m)
                  ;(e.currentTarget.parentElement?.parentElement?.children[m]?.querySelector('button') as HTMLButtonElement | null)?.focus()
                }}
              >
                <span className="oo-n">
                  {n === i && <motion.span layoutId="oo-n-ring" className="oo-n-ring" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                  0{x.n}
                </span>
                <span className="oo-name">{x.name}</span>
                <span className="oo-line">{x.line}</span>
              </button>
              {n < STEPS.length - 1 && (
                <span className="oo-bar" aria-hidden>
                  <motion.i
                    key={n === i ? 'run' + i + String(auto) : 'idle'}
                    initial={{ scaleX: n < i ? 1 : 0 }}
                    animate={{ scaleX: n < i || (n === i && auto) ? 1 : 0 }}
                    transition={n === i && auto ? { duration: DUR / 1000, ease: 'linear' } : { type: 'spring', stiffness: 120, damping: 20 }}
                  />
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="oo-stack">
          <span className="oo-ghost oo-ghost-2" aria-hidden />
          <span className="oo-ghost oo-ghost-1" aria-hidden />
          <motion.div
            ref={card}
            className="oo-card"
            id="oo-card"
            role="tabpanel"
            aria-labelledby={'oo-tab-' + s.id}
            style={{ rotateX: tilt ? rx : 0, rotateY: tilt ? ry : 0, transformPerspective: 1100 }}
            onPointerMove={onMove}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)}
            onPointerLeave={() => {
              onLeave()
              setHold(false)
            }}
            onFocus={() => setHold(true)}
            onBlur={() => setHold(false)}
            drag={reduce ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 500) go(i + (info.offset.x < 0 ? 1 : -1))
            }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <h3 className="oo-card-t">{s.name}</h3>
                <p className="oo-card-s">{s.when}</p>
                <div className="oo-fan" aria-hidden>
                  <motion.div className="oo-fan-c oo-fan-l" initial={{ rotate: 0, x: 60 }} animate={{ rotate: -7, x: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}>
                    <Img k={SIDE[s.id][0]} sizes="200px" alt="" />
                  </motion.div>
                  <motion.div className="oo-fan-c oo-fan-r" initial={{ rotate: 0, x: -60 }} animate={{ rotate: 7, x: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}>
                    <Img k={SIDE[s.id][1]} sizes="200px" alt="" />
                  </motion.div>
                  <div className="oo-fan-c oo-fan-m" style={{ background: TINT[s.id] }}>
                    <Img k={hero.img} sizes="200px" alt="" />
                  </div>
                </div>
                <ul className="oo-rows">
                  {rows.map((r, n) => (
                    <motion.li key={r.p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 + n * 0.05, ease: EASE }}>
                      <span className="oo-row-tag">{r.tag}</span>
                      <span className="oo-row-name">
                        {brandById(r.p.brand).name} <b>{r.p.short}</b>
                      </span>
                      <span className="oo-row-price">{money(r.p.price)}</span>
                      <button
                        className="o-mini"
                        onPointerDownCapture={(e) => e.stopPropagation()}
                        onClick={() => {
                          addProduct(r.p.id)
                          setAdded(r.p.id)
                          window.setTimeout(() => setAdded(null), 1600)
                        }}
                        aria-label={`Add ${brandById(r.p.brand).name} ${r.p.name} to bag`}
                      >
                        {added === r.p.id ? 'Added' : 'Add'}
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <p className="o-fine oo-hint" aria-hidden>
            <span className="oo-hint-mouse">Hover the card to pause</span>
            <span className="oo-hint-touch">Tap a step</span>, or swipe to skip
          </p>
          <div className="oo-why" id="why">
            <h3 className="oo-why-t">Thin to thick. Sunscreen last.</h3>
            <p className="o-sub">
              Watery products go on first so they can sink in; creams go on top to hold everything in. In the morning, sunscreen is always the final
              step, whichever brand it comes from.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── Nº 05 · The shelf ───── */
/** What comes out of each bottle when it's held and tipped. */
export const LIQUID: Record<string, string> = {
  'krave-matcha': '#bfe0a2',
  'pc-bha': '#f3f8ff',
  'pc-c15': '#f3bd5c',
  'byoma-serum': '#d6e6ff',
  'drjart-cicapair': '#cfe8c4',
  'byoma-gel': '#ffe2ee',
  'drjart-ceramidin': '#fffaf1',
  'sg-unseen': '#f1f6ff',
}

/** Tubes that stand on their cap: they squeeze out of the bottom instead of tipping over. */
const CAP_DOWN = new Set(['krave-matcha', 'sg-unseen'])

/** Press and hold a shelf bottle: it tips over and drips into a little pool; a quick click still opens it. */
function usePour(still: boolean) {
  const card = useRef<HTMLButtonElement>(null)
  const [on, setOn] = useState(false)
  const [drops, setDrops] = useState<{ id: number; x: number; y: number }[]>([])
  const [pool, setPool] = useState(0)
  const [poolX, setPoolX] = useState(50)
  const timer = useRef(0)
  const poured = useRef(false)
  const seq = useRef(0)

  const stop = () => {
    window.clearTimeout(timer.current)
    setOn(false)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // while tipped, a drop leaves the nozzle every so often
  useEffect(() => {
    if (!on) {
      const t = window.setTimeout(() => setPool(0), 900)
      return () => window.clearTimeout(t)
    }
    let iv = 0
    const drip = () => {
      const c = card.current
      const m = c?.querySelector('.os-nozzle')
      if (!c || !m) return
      const a = c.getBoundingClientRect()
      const b = m.getBoundingClientRect()
      const x = ((b.left + b.width / 2 - a.left) / a.width) * 100
      const y = ((b.top + b.height / 2 - a.top) / a.height) * 100
      setPoolX(Math.max(28, Math.min(72, x)))
      setDrops((d) => [...d.slice(-10), { id: ++seq.current, x, y }])
    }
    const first = window.setTimeout(() => {
      drip()
      iv = window.setInterval(drip, 300)
    }, 620)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(iv)
    }
  }, [on])

  return {
    card,
    on,
    drops,
    pool,
    poolX,
    land: (id: number) => {
      setDrops((d) => d.filter((x) => x.id !== id))
      setPool((p) => Math.min(p + 1, 10))
    },
    consumeClick: () => {
      const was = poured.current
      poured.current = false
      return was
    },
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        if (still || e.button > 0) return
        poured.current = false
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => {
          poured.current = true
          setOn(true)
        }, 260)
      },
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
  }
}

/** One shelf card: deals in tipped back in 3D, drifts with scroll at its own depth, glides on filter. */
function ShelfItem({ p, n, depth, still, added, flying, onOpen, onAdd }: { p: Product; n: number; depth: MotionValue<number>; still: boolean; added: boolean; flying: boolean; onOpen: (card: HTMLElement) => void; onAdd: () => void }) {
  // big cards drift up, small ones down: two depths across the row
  const y = useTransform(depth, [0, 1], still ? [0, 0] : n % 2 ? [-28, 28] : [44, -44])
  const pour = usePour(still)
  return (
    <motion.div
      layout={!still}
      className={'os-item' + (n % 2 ? ' is-s' : '')}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.35, ease: EASE } }}
      transition={{ layout: { duration: 0.7, ease: EASE } }}
    >
      <motion.div style={{ y }}>
        <div className="os-arc">
        <motion.div
          className="os-deal"
          initial={still ? { opacity: 0 } : { opacity: 0, y: 110, rotateX: 48, scale: 0.9, transformPerspective: 900 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 1.15, delay: n * 0.08, ease: EASE }}
        >
          <button
            ref={pour.card}
            className={'os-card' + (flying ? ' is-fly' : '') + (pour.on ? ' is-pour' : '') + (CAP_DOWN.has(p.id) ? ' is-down' : '')}
            style={{ background: TINT[p.step], ['--d' as string]: `${n * -0.8}s`, ['--i' as string]: n, ['--liq' as string]: LIQUID[p.id] ?? '#f4f7ff' }}
            {...pour.handlers}
            onClick={(e) => {
              if (pour.consumeClick()) return
              onOpen(e.currentTarget)
            }}
            aria-label={`${brandById(p.brand).name} ${p.name}, ${money(p.price)}. Quick view`}
          >
            <span className="os-tip">
              <Img k={p.img} sizes="240px" alt="" />
              <i className="os-nozzle" />
            </span>
            {pour.drops.map((d) => (
              <motion.span
                key={d.id}
                className="os-drip"
                style={{ left: `${d.x}%` }}
                initial={{ top: `${d.y}%`, scale: 0.2 }}
                animate={{ top: '83%', scale: 1 }}
                transition={{ top: { duration: Math.max(0.25, (83 - d.y) / 90), ease: 'easeIn' }, scale: { duration: 0.18 } }}
                onAnimationComplete={() => pour.land(d.id)}
              />
            ))}
            <motion.span
              className="os-pool"
              style={{ left: `${pour.poolX}%` }}
              initial={false}
              animate={pour.pool ? { opacity: 1, scaleX: 0.3 + pour.pool * 0.075, scaleY: 0.45 + pour.pool * 0.055 } : { opacity: 0, scaleX: 1, scaleY: 0.3 }}
              transition={pour.pool ? { duration: 0.45, ease: EASE } : { duration: 1.4, ease: EASE }}
            />
            {!still && <span className="os-try" aria-hidden="true">Hold to pour</span>}
          </button>
          <p className="os-meta">
            <span>
              {stepById(p.step).name} · {brandById(p.brand).name}
            </span>
            {p.short}
            <b>
              {money(p.price)} <em>· {p.size}</em>
            </b>
          </p>
          <button className="o-mini os-add" onClick={onAdd} aria-label={`Add ${brandById(p.brand).name} ${p.name} to routine`}>
            {added ? 'Added' : 'Add to routine'}
          </button>
        </motion.div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Where the bottle actually sits in a shelf card: the image's content box, fitted to the photo's shape. */
function imageBox(card: HTMLElement): FlyFrom | undefined {
  const im = card.querySelector('img')
  if (!im) return
  const r = im.getBoundingClientRect()
  const cs = getComputedStyle(im)
  const pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom)
  const w = r.width - pl - pr, h = r.height - pt - pb
  const ar = (im.naturalWidth || im.width) / (im.naturalHeight || im.height) || 1
  const fw = w / h > ar ? h * ar : w
  const fh = w / h > ar ? h : w / ar
  return { left: r.left + pl + (w - fw) / 2, top: r.top + pt + (h - fh) / 2, width: fw, height: fh }
}

const SHELF_TITLE = 'Eight products from five brands. Real prices, real packaging, nothing extra'

export function Shelf3({ children }: { children?: React.ReactNode }) {
  const [qv, setQv] = useState<Product | null>(null)
  // the product whose bottle is out of its card, flying to or from the quick view
  const [fly, setFly] = useState<{ id: string; from?: FlyFrom } | null>(null)
  const freeze = useRef(false)
  const row = useRef<HTMLDivElement>(null)
  const { shop, setShop, addProduct } = useStore()
  const [added, setAdded] = useState<string | null>(null)
  const reduce = useReducedMotion()
  // one smoothed scroll value drives every card's depth drift
  const sec = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: sec, offset: ['start end', 'end start'] })
  const depth = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.5 })
  const list = PRODUCTS.filter((p) => (shop.step === 'all' || p.step === shop.step) && (shop.brand === 'all' || p.brand === shop.brand))
  // a new filter starts the row from its first product
  useEffect(() => {
    if (row.current && (shop.step !== 'all' || shop.brand !== 'all')) row.current.scrollLeft = 0
  }, [shop])
  // open on the middle of the row, as a gallery would
  useEffect(() => {
    const r = row.current
    if (r) r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2
  }, [])
  // the shelf glides on its own and bends into a gentle 3D arc around the centre;
  // it eases to a stop while someone hovers, touches or tabs into it
  const rowIn = useInView(row, { amount: 0.2 })
  useEffect(() => {
    const r = row.current
    if (!r || reduce || !rowIn) return
    let raf = 0
    let last = performance.now()
    let pos = r.scrollLeft
    let v = 0
    let dir = 1
    let held = false
    let idle = 0
    const SPEED = 34 // px per second
    const hold = () => { held = true; window.clearTimeout(idle) }
    const free = (ms = 0) => { window.clearTimeout(idle); idle = window.setTimeout(() => { held = false; pos = r.scrollLeft }, ms) }
    const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse') hold() }
    const leave = (e: PointerEvent) => { if (e.pointerType === 'mouse') free() }
    const touch = () => { hold(); free(2500) }
    const focusIn = () => hold()
    const focusOut = () => free()
    r.addEventListener('pointerenter', enter)
    r.addEventListener('pointerleave', leave)
    r.addEventListener('touchstart', touch, { passive: true })
    r.addEventListener('wheel', touch, { passive: true })
    r.addEventListener('focusin', focusIn)
    r.addEventListener('focusout', focusOut)
    r.classList.add('is-glide')
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const max = r.scrollWidth - r.clientWidth
      if (Math.abs(r.scrollLeft - pos) > 2) pos = r.scrollLeft // someone scrolled it by hand
      if (pos >= max - 1) dir = -1
      else if (pos <= 1) dir = 1
      if (freeze.current) v = 0 // hold still while a bottle is out of its card
      const target = held || freeze.current || max < 2 ? 0 : dir * SPEED
      v += (target - v) * Math.min(1, dt * 2.2) // ease in, ease out, smooth turnarounds
      if (Math.abs(v) > 0.05) {
        pos = Math.max(0, Math.min(max, pos + v * dt))
        r.scrollLeft = pos
      }
      const box = r.getBoundingClientRect()
      const mid = box.left + box.width / 2
      const half = box.width / 2
      for (const el of r.querySelectorAll<HTMLElement>('.os-item')) {
        const b = el.getBoundingClientRect()
        const d = Math.max(-1.3, Math.min(1.3, (b.left + b.width / 2 - mid) / half))
        const arc = el.querySelector<HTMLElement>('.os-arc')
        if (arc) arc.style.transform = `perspective(1100px) rotateY(${(-d * 16).toFixed(2)}deg) translateZ(${(-Math.abs(d) * 60).toFixed(1)}px)`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(idle)
      r.classList.remove('is-glide')
      r.removeEventListener('pointerenter', enter)
      r.removeEventListener('pointerleave', leave)
      r.removeEventListener('touchstart', touch)
      r.removeEventListener('wheel', touch)
      r.removeEventListener('focusin', focusIn)
      r.removeEventListener('focusout', focusOut)
    }
  }, [reduce, rowIn])
  return (
    <section className="o-sec os" id="shelf" ref={sec} aria-labelledby="os-title">
      <Label>Shop by step</Label>
      {reduce ? (
        <Say id="os-title">{SHELF_TITLE}</Say>
      ) : (
        <motion.h2 id="os-title" className="o-h2" aria-label={SHELF_TITLE} initial="h" whileInView="s" viewport={{ once: true, amount: 0.6 }} variants={{ s: { transition: { staggerChildren: 0.055 } } }}>
          {SHELF_TITLE.split(' ').map((w, k) => (
            <span key={k} aria-hidden="true">
              <motion.span className="os-w" variants={{ h: { opacity: 0, y: '0.55em', filter: 'blur(10px)' }, s: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.9, ease: EASE } } }}>
                {w}
              </motion.span>{' '}
            </span>
          ))}
        </motion.h2>
      )}
      <div className="os-filter" role="group" aria-label="Filter the shelf by step">
        {[{ id: 'all' as const, name: 'All steps' }, ...STEPS].map((x) => (
          <button key={x.id} className="o-mini os-step" aria-pressed={shop.step === x.id} onClick={() => setShop({ step: x.id, brand: shop.brand })}>
            {shop.step === x.id && <motion.span className="os-pill" layoutId="os-pill" transition={{ duration: reduce ? 0 : 0.55, ease: EASE }} />}
            {x.name}
          </button>
        ))}
        {shop.brand !== 'all' && (
          <button className="o-mini" aria-pressed="true" onClick={() => setShop({ step: shop.step, brand: 'all' })} aria-label={`Showing ${brandById(shop.brand).name} only. Show all brands`}>
            {brandById(shop.brand).name} ×
          </button>
        )}
      </div>
      <div className="os-row" ref={row}>
        <AnimatePresence mode="popLayout">
          {list.map((p, n) => (
            <ShelfItem
              key={p.id}
              p={p}
              n={n}
              depth={depth}
              still={!!reduce}
              added={added === p.id}
              flying={fly?.id === p.id}
              onOpen={(card) => {
                freeze.current = true
                setFly({ id: p.id, from: reduce ? undefined : imageBox(card) })
                setQv(p)
              }}
              onAdd={() => {
                addProduct(p.id)
                setAdded(p.id)
                window.setTimeout(() => setAdded(null), 1600)
              }}
            />
          ))}
        </AnimatePresence>
      </div>
      {children}
      {createPortal(
        <AnimatePresence
          onExitComplete={() => {
            setFly(null)
            freeze.current = false
          }}
        >
          {qv && <QuickView key={qv.id} p={qv} from={fly?.from} onClose={() => setQv(null)} />}
        </AnimatePresence>,
        document.body,
      )}
    </section>
  )
}

/* ── Nº 07 · Reviews (demo) ───── */
const REVIEWS = [
  { quote: 'Four steps I can do half asleep.', name: 'Mira K.', concern: 'Breakouts' },
  { quote: "I finally threw out six bottles I didn't need.", name: 'Jonah L.', concern: 'Dryness' },
  { quote: "Three brands I'd never heard of, and they work together.", name: 'Ana P.', concern: 'Redness' },
]
export function Reviews3() {
  const [i, setI] = useState(0)
  const r = REVIEWS[i]
  const go = (d: number) => setI((n) => (n + d + REVIEWS.length) % REVIEWS.length)
  return (
    <section className="o-sec orv" aria-labelledby="orv-title">
      <Label>Routines in real life · demo</Label>
      <h2 id="orv-title" className="sr-only">
        Routines in real life: reviews
      </h2>
      <div className="orv-q" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.figure key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: EASE }}>
            <blockquote className="o-h2">“{r.quote}”</blockquote>
            <figcaption>
              {r.name} · {r.concern} routine
            </figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>
      <div className="orv-nav">
        <button className="o-round" onClick={() => go(-1)} aria-label="Previous review">
          ←
        </button>
        <span className="o-fine">
          {i + 1} / {REVIEWS.length}
        </span>
        <button className="o-round" onClick={() => go(1)} aria-label="Next review">
          →
        </button>
      </div>
      <p className="o-fine orv-note">Written for this concept to show how the section works. Not from real customers.</p>
    </section>
  )
}

/* ── Footer ───── */
const CREDITS = [
  ['Front portrait', 'Andrea Piacquadio'],
  ['Smiling portrait with freckles', 'Andrea Piacquadio'],
  ['Profile in low sun', 'Nikolina'],
  ['Skin close-up', 'nana'],
  ['Water on forearms', 'Victoria Rudik'],
  ['Portrait, cheekbone light', 'Polina Kovaleva'],
  ['Cheek and jaw', 'Valeria Boltneva'],
  ['Gel texture', 'Allec Gomes'],
  ['Serum drop', 'Jill Burrow'],
  ['Cream texture', 'Jocelyn Morales'],
  ['Sunscreen on skin', 'Anna Shvets'],
]
export function Footer3() {
  const { openConsult } = useStore()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'error' | 'done'>('idle')
  return (
    <footer className="of">
      <div className="of-panels">
        <div className="of-panel">
          <p className="of-k">
            <i />
            Want skincare
            <br />
            without the noise?
          </p>
          <div className="of-bottom">
            <h2 className="of-big">Letters, now and then</h2>
            {state === 'done' ? (
              <p className="of-done" role="status">
                Thank you. You're on the list (demo, nothing is sent).
              </p>
            ) : (
              <form
                className="o-form"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  setState(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'done' : 'error')
                }}
              >
                <label className="sr-only" htmlFor="of-email">
                  Email address
                </label>
                <input
                  id="of-email"
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (state === 'error') setState('idle')
                  }}
                  aria-invalid={state === 'error'}
                  aria-describedby="of-email-note"
                />
                <button className="o-pill o-pill-dark" type="submit">
                  Join the list
                </button>
                <p id="of-email-note" className={'o-fine of-note' + (state === 'error' ? ' is-err' : '')}>
                  {state === 'error' ? 'Please enter an email address like name@example.com.' : 'One letter a month. Unsubscribe anytime.'}
                </p>
              </form>
            )}
          </div>
        </div>
        <div className="of-panel">
          <p className="of-k">
            <i />
            Not sure which routine is yours?
            <br />
            Ask Noor's team.
          </p>
          <div className="of-bottom">
            <button className="of-big of-link" onClick={() => openConsult()}>
              Ask a question →
            </button>
          </div>
        </div>
      </div>
      <nav className="of-links" aria-label="Footer">
        <a href="#routine">Routines</a>
        <a href="#shelf">Shop by step</a>
        <a href="#brands">Brands</a>
        <a href="#refills">Refills</a>
        <a href="#about">About</a>
      </nav>
      <details className="of-credits">
        <summary className="o-fine">Photography credits · Pexels &amp; Unsplash licences</summary>
        <ul>
          {CREDITS.map(([w, who]) => (
            <li key={w}>
              {who} <span>· {w}</span>
            </li>
          ))}
        </ul>
      </details>
      <div className="of-base">
        <span>© Skinorder 2026 · a concept store</span>
        <span>Prices checked on the brands' US sites, 15 Dec 2026</span>
        <span>Nothing here is for sale</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  )
}
