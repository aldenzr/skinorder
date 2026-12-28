import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { CONCERNS, PRODUCTS, STEPS, brandById, money, stepById, type Product, type StepId } from '../data/catalog'
import { QuickView, type FlyFrom } from '../sections/Shop'
import { Img, isSquat } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { DUR, GLIDE, VIEW, SCROLL_SPRING } from '../lib/motion'
import { useStore } from '../state/store'
import { createPortal } from 'react-dom'
import { HELP_HREF } from '../data/help'

/* ── shared bits ─────────────────────────────────────────── */
export function Label({ children }: { children: React.ReactNode }) {
  return (
    <motion.p className="o-label" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEW} transition={{ duration: DUR.base, ease: EASE }}>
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
  cleanse: [{ tag: 'Morning and night', p: PRODUCTS.find((p) => p.id === 'so-cleanser')! }],
  treat: CONCERNS.map((c) => ({ tag: 'For ' + c.name.toLowerCase(), p: PRODUCTS.find((p) => p.step === 'treat' && p.concern === c.id)! })),
  hydrate: [
    { tag: 'Morning', p: PRODUCTS.find((p) => p.id === 'so-gel-cream')! },
    { tag: 'Night', p: PRODUCTS.find((p) => p.id === 'so-cream')! },
  ],
  protect: [{ tag: 'Every morning', p: PRODUCTS.find((p) => p.id === 'so-sunscreen')! }],
}

export function Order() {
  const [i, setI] = useState(0)
  const reduce = !!useReducedMotion()
  const { addProduct, picked } = useStore()
  const [added, setAdded] = useState<string | null>(null)
  const sec = useRef<HTMLElement>(null)
  const inView = useInView(sec, { amount: 0.4 })
  const seen = useInView(sec, { once: true, amount: 0.25 })
  const [hold, setHold] = useState(false)
  // the step we came from stays under the wipe
  const [prev, setPrev] = useState<number | null>(null)
  const go = (n: number) => {
    const m = (n + STEPS.length) % STEPS.length
    if (m === i) return
    setPrev(i)
    setI(m)
  }
  const running = inView && !hold && !reduce
  const heroOf = (id: StepId) => (id === 'treat' ? (ROWS.treat.find((r) => r.p.concern === picked) ?? ROWS.treat[0]).p : ROWS[id][0].p)

  return (
    <section
      ref={sec}
      className={'o-sec ow' + (seen ? ' is-seen' : '')}
      id="order"
      aria-labelledby="ow-title"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <div className="ow-in">
        <div className="ow-text">
          <motion.h2
            id="ow-title"
            className="ow-title"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEW}
            transition={{ duration: 0.9, ease: EASE }}
          >
            We choose the products. You apply them in order.
          </motion.h2>
          <motion.p
            className="ow-sub"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEW}
            transition={{ duration: 0.9, delay: 0.08, ease: EASE }}
          >
            Why the order matters: thin to thick. Sunscreen last.
          </motion.p>

          <ol className="ow-steps">
            {STEPS.map((x, n) => {
              const on = n === i
              return (
                <motion.li
                  key={x.id}
                  className={'ow-step' + (on ? ' is-on' : '')}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEW}
                  transition={{ duration: DUR.base, delay: 0.1 + n * 0.07, ease: EASE }}
                >
                  <button className="ow-head" onClick={() => go(n)} aria-expanded={on} aria-controls={'ow-rows-' + x.id}>
                    <span className="ow-n">0{x.n}</span>
                    <span className="ow-name">{x.name}</span>
                  </button>
                  {/* the step's timer: a hairline that fills, then hands over to the next step */}
                  <span className="ow-line" aria-hidden>
                    {on && (
                      <i
                        key={i}
                        className={reduce ? 'is-full' : ''}
                        style={{ animationPlayState: running ? 'running' : 'paused' }}
                        onAnimationEnd={() => go(i + 1)}
                      />
                    )}
                  </span>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.ul
                        id={'ow-rows-' + x.id}
                        className="ow-rows"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1, transition: { height: { duration: 0.6, ease: EASE }, opacity: { duration: 0.5, delay: 0.15 } } }}
                        exit={{ height: 0, opacity: 0, transition: { height: { duration: 0.5, ease: EASE }, opacity: { duration: 0.2 } } }}
                      >
                        <li className="ow-what">{x.line}</li>
                        {ROWS[x.id].map((r, k) => (
                          <motion.li
                            key={r.p.id}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 + k * 0.06, ease: EASE }}
                          >
                            <span className="ow-tag">{r.tag}</span>
                            <span className="ow-prod">
                              {r.p.short}
                            </span>
                            <span className="ow-price">{money(r.p.price)}</span>
                            <button
                              className="ow-add"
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
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </motion.li>
              )
            })}
          </ol>
        </div>

        {/* one quiet panel: each step wipes up over the last, its product floating in it */}
        <div className="ow-visual" aria-hidden>
          {STEPS.map((x, n) => (
            <div key={x.id} className={'ow-layer' + (n === i ? ' is-on' : n === prev ? ' is-was' : '')} style={{ background: TINT[x.id] }}>
              <div className={'ow-float' + (isSquat(heroOf(x.id).img) ? ' is-squat' : '')}>
                <Img k={heroOf(x.id).img} sizes="(max-width: 860px) 70vw, 400px" alt="" />
              </div>
            </div>
          ))}
          <span className="ow-shadow" />
        </div>
      </div>
    </section>
  )
}

/* ── Nº 05 · The shelf ───── */
/** What comes out of each bottle when it's held and tipped. */
export const LIQUID: Record<string, string> = {
  'so-cleanser': '#cfe6d6',
  'so-exfoliant': '#f3f8ff',
  'so-brightening': '#f0d9a0',
  'so-hydrating': '#d6e6ff',
  'so-soothing': '#e3ddf0',
  'so-gel-cream': '#e4f3f2',
  'so-cream': '#fffaf1',
  'so-sunscreen': '#fff3ea',
}

/** Tubes that stand on their cap: they squeeze out of the bottom instead of tipping over. */
const CAP_DOWN = new Set(['so-cleanser', 'so-sunscreen'])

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
  const start = useRef({ x: 0, y: 0 })

  const stop = () => {
    window.clearTimeout(timer.current)
    setOn(false)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  // the row tells its cards when a mouse drag starts
  useEffect(() => {
    const row = card.current?.closest('.os-row')
    if (!row) return
    row.addEventListener('os-drag', stop)
    return () => row.removeEventListener('os-drag', stop)
  }, [])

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
        start.current = { x: e.clientX, y: e.clientY }
        poured.current = false
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => {
          poured.current = true
          setOn(true)
        }, 260)
      },
      onPointerMove: (e: React.PointerEvent) => {
        // moving means scrolling or dragging, not holding to pour
        if (!on && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) window.clearTimeout(timer.current)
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
  const y = useTransform(depth, [0, 1], still ? [0, 0] : n % 2 ? [-12, 12] : [18, -18])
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

const SHELF_TITLE = 'Shop by step'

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
  const depth = useSpring(scrollYProgress, SCROLL_SPRING)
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
  // the row bends into a gentle 3D arc around its centre. It only moves when
  // someone scrolls it (no auto-scroll fighting the hand), and the arc is
  // recomputed on scroll, not every frame.
  useEffect(() => {
    const r = row.current
    if (!r) return
    let raf = 0
    const bend = () => {
      raf = 0
      const box = r.getBoundingClientRect()
      const mid = box.left + box.width / 2
      const half = box.width / 2 || 1
      // every position is read before any card is turned: one layout pass, not one per card
      const cards = Array.from(r.querySelectorAll<HTMLElement>('.os-item'), (el) => {
        const b = el.getBoundingClientRect()
        return { arc: el.querySelector<HTMLElement>('.os-arc'), c: b.left + b.width / 2 }
      })
      for (const { arc, c } of cards) {
        if (!arc) continue
        if (reduce) {
          arc.style.transform = ''
          continue
        }
        const d = Math.max(-1.3, Math.min(1.3, (c - mid) / half))
        arc.style.transform = `perspective(1100px) rotateY(${(-d * 16).toFixed(2)}deg) translateZ(${(-Math.abs(d) * 60).toFixed(1)}px)`
      }
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(bend)
    }
    queue()
    // cards glide into new places when the filter changes: follow them for a moment
    const follow = window.setInterval(queue, 120)
    const stopFollow = window.setTimeout(() => window.clearInterval(follow), 900)
    r.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)

    // ── the glide ──
    // Every way of moving the row (wheel, trackpad, drag, swipe) sets a target; one
    // critically damped spring carries the row there. It eases in from rest, keeps the
    // hand's speed on release, and lands on a card without overshoot or a snap jump.
    const smooth = !reduce
    if (smooth) r.classList.add('is-smooth')
    let x = r.scrollLeft // where the spring is
    let v = 0 // its speed, px/s
    let target = x
    let w: number = GLIDE.wheel // spring rate, 1/s: higher follows tighter
    let glide = 0
    let last = 0
    let settleT = 0
    let origin: number | null = null // where the current wheel gesture began
    const max = () => r.scrollWidth - r.clientWidth
    const clamp = (n: number) => Math.max(0, Math.min(max(), n))
    // the resting places: each card centred, plus both ends of the row. Given where the
    // gesture began, it lands on the nearest place in the direction of travel, so even a
    // small push moves on by one card instead of springing back.
    const nearest = (to: number, from?: number) => {
      const rr = r.getBoundingClientRect()
      const mid = rr.left + rr.width / 2
      let best = clamp(to)
      let d = Infinity
      const spots = [0, max()]
      for (const el of r.querySelectorAll<HTMLElement>('.os-item')) {
        const b = el.getBoundingClientRect()
        spots.push(clamp(r.scrollLeft + b.left + b.width / 2 - mid))
      }
      const dir = from === undefined || Math.abs(to - from) < GLIDE.nudge ? 0 : Math.sign(to - from)
      for (const sp of spots) {
        if (dir && (sp - from!) * dir < 1) continue
        if (Math.abs(sp - to) < d) (d = Math.abs(sp - to)), (best = sp)
      }
      return best
    }
    const step = (t: number) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016)
      last = t
      // two half-steps keep the spring stable on slow frames
      for (let k = 0; k < 2; k++) {
        const h = dt / 2
        v += (w * w * (target - x) - 2 * w * v) * h
        x += v * h
      }
      if (Math.abs(target - x) < 0.4 && Math.abs(v) < 8) {
        x = target
        v = 0
      }
      r.scrollLeft = x
      bend()
      glide = x === target ? 0 : requestAnimationFrame(step)
    }
    const go = (to: number, rate: number) => {
      target = clamp(to)
      w = rate
      if (!glide) {
        // pick up from wherever the row really is (a filter or resize may have moved it)
        if (Math.abs(r.scrollLeft - x) > 1) (x = r.scrollLeft), (v = 0)
        last = performance.now()
        glide = requestAnimationFrame(step)
      }
    }
    const halt = () => {
      cancelAnimationFrame(glide)
      glide = 0
      window.clearTimeout(settleT)
      origin = null
      x = r.scrollLeft
      v = 0
    }

    // wheel and trackpad: sideways intent only (or shift + wheel); vertical goes to the page
    const wheel = (e: WheelEvent) => {
      if (!smooth) return
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY) || (e.shiftKey && e.deltaY !== 0)
      if (!sideways) return
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? r.clientWidth : 1
      const from = glide ? target : r.scrollLeft
      const to = clamp(from + raw * unit * GLIDE.wheelGain)
      // at an end, let the gesture go (no trapped wheel)
      if (to === from && !glide) return
      e.preventDefault()
      if (!glide) (x = r.scrollLeft), (v = 0)
      if (origin === null) origin = from
      go(to, GLIDE.wheel)
      // once the hand stops, ease onto the next card along
      window.clearTimeout(settleT)
      settleT = window.setTimeout(() => {
        go(nearest(target, origin ?? undefined), GLIDE.settle)
        origin = null
      }, GLIDE.settleAfter)
    }

    // drag: mouse and touch alike. The row follows the hand 1:1, then glides on.
    // Vertical swipes stay with the page (touch-action: pan-y).
    let down: { x: number; left: number; id: number; touch: boolean } | null = null
    let dragged = false
    let trail: [number, number][] = []
    const pd = (e: PointerEvent) => {
      if (!smooth && e.pointerType !== 'mouse') return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      halt()
      down = { x: e.clientX, left: r.scrollLeft, id: e.pointerId, touch: e.pointerType !== 'mouse' }
      dragged = false
      trail = [[e.timeStamp, e.clientX]]
    }
    const pm = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return
      const dx = e.clientX - down.x
      if (!dragged && Math.abs(dx) > 6) {
        dragged = true
        r.classList.add('is-drag')
        // a drag is not a press-and-hold: let the bottle go
        r.dispatchEvent(new CustomEvent('os-drag'))
      }
      if (!dragged) return
      x = clamp(down.left - dx)
      r.scrollLeft = x
      trail.push([e.timeStamp, e.clientX])
      if (trail.length > 8) trail.shift()
    }
    const pu = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return
      const was = dragged
      const start = down.left
      down = null
      r.classList.remove('is-drag')
      if (!was || !smooth) return
      // release speed over the last ~100ms of movement
      const now = e.timeStamp
      const recent = trail.filter(([t]) => now - t < 100)
      const [t0, x0] = recent[0] ?? trail[0]
      const [t1, x1] = trail[trail.length - 1]
      const vel = t1 > t0 ? (-(x1 - x0) / (t1 - t0)) * 1000 : 0 // px/s, row direction
      // the throw carries a measured distance, at most most of a screen
      const reach = Math.max(-r.clientWidth * 0.8, Math.min(r.clientWidth * 0.8, vel * GLIDE.throw))
      x = r.scrollLeft
      v = vel
      go(nearest(x + reach, start), GLIDE.settle)
    }
    const cancel = (e: PointerEvent) => {
      if (down && e.pointerId === down.id) {
        down = null
        r.classList.remove('is-drag')
      }
    }
    // swallow the click that ends a drag so it doesn't open the quick view
    const click = (e: MouseEvent) => {
      if (dragged) {
        e.preventDefault()
        e.stopPropagation()
        dragged = false
      }
    }
    r.addEventListener('wheel', wheel, { passive: false })
    r.addEventListener('pointerdown', pd)
    window.addEventListener('pointermove', pm)
    window.addEventListener('pointerup', pu)
    window.addEventListener('pointercancel', cancel)
    r.addEventListener('click', click, true)
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(glide)
      window.clearTimeout(settleT)
      r.classList.remove('is-smooth')
      r.removeEventListener('wheel', wheel)
      window.removeEventListener('pointercancel', cancel)
      window.clearInterval(follow)
      window.clearTimeout(stopFollow)
      r.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      r.removeEventListener('pointerdown', pd)
      window.removeEventListener('pointermove', pm)
      window.removeEventListener('pointerup', pu)
      r.removeEventListener('click', click, true)
    }
  }, [reduce, list.length, shop])
  return (
    <section className="o-sec os" id="shelf" ref={sec} aria-labelledby="os-title">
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
export const REVIEWS = [
  { quote: 'Four steps I can do half asleep.', name: 'Mira K.', concern: 'Breakouts' },
  { quote: "I finally threw out six bottles I didn't need.", name: 'Jonah L.', concern: 'Dryness' },
  { quote: 'Every bottle tells me which step it is.', name: 'Ana P.', concern: 'Redness' },
]
export function Reviews3() {
  const [i, setI] = useState(0)
  const r = REVIEWS[i]
  const go = (d: number) => setI((n) => (n + d + REVIEWS.length) % REVIEWS.length)
  return (
    <section className="o-sec orv" aria-labelledby="orv-title">
      <div className="orv-grid">
        <figure className="orv-ph">
          <Img k="s/r-review" sizes="(max-width: 760px) 100vw, 46vw" alt="A woman with her hair pulled back holds an amber dropper bottle of serum" />
        </figure>
        <div className="orv-tx">
          <div>
            <span className="o-label orv-label">Reviews</span>
            <h2 id="orv-title" className="orv-title">
              Routines in real life
            </h2>
          </div>
          <div className="orv-bot" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure key={i} className="orv-q" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: EASE }}>
                <blockquote>“{r.quote}”</blockquote>
                <figcaption className="orv-foot">
                  <b>{r.name}</b>
                  <span>{r.concern} routine</span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
            <div className="orv-nav">
              <button className="o-round orv-prev" onClick={() => go(-1)} aria-label="Previous review">
                ←
              </button>
              <span className="orv-count" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
                <small> / {String(REVIEWS.length).padStart(2, '0')}</small>
              </span>
              <button className="o-round" onClick={() => go(1)} aria-label="Next review">
                →
              </button>
            </div>
          </div>
        </div>
      </div>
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
  ['Serum and dropper', 'Olha Ruskykh'],
  ['From the counter portrait', 'Ron Lach'],
]
export function Footer3() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'error' | 'done'>('idle')
  return (
    <footer className="of">
      <div className="of-panels">
        <div className="of-panel">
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
                  {state === 'error' ? 'Please enter an email address like name@example.com.' : ''}
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
      <div className="of-help" id="help">
        <p>
          Not sure which routine is yours? <span className="of-help-ask">Ask the Skinorder team.</span>
        </p>
        {HELP_HREF ? (
          <a className="o-pill" href={HELP_HREF}>
            Ask a question
          </a>
        ) : (
          <p className="of-help-soon">
            <span>Ask a question</span> · contact details coming soon
          </p>
        )}
      </div>
      <nav className="of-links" aria-label="Footer">
        <a href="#counter">About</a>
        <a href="#routine">Routines</a>
        <a href="#shelf">Shop by step</a>
      </nav>
      <details className="of-credits">
        <summary className="o-fine">Photo credits</summary>
        <ul>
          {CREDITS.map(([w, who]) => (
            <li key={w}>
              {who} <span>· {w}</span>
            </li>
          ))}
        </ul>
      </details>
      <div className="of-base">
        <span>© Skinorder 2026 · A concept store. Nothing is for sale; reviews are illustrative.</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  )
}
