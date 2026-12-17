import { createPortal } from 'react-dom'
import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { STEPS, brandById, money, productById, type Product } from '../data/catalog'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { QuickView } from '../sections/Shop'

/* The set, in a 1100 × 640 unit space. Light comes from the upper left (as on the wall), shadows fall right. */
type Plinth = { x: number; w: number; h: number; base: number; kind: 'block' | 'cyl'; row: 0 | 1; items: { id: string; h: number; dx: number }[] }
const SET: Plinth[] = [
  { x: 462, w: 150, h: 210, base: 548, kind: 'block', row: 0, items: [{ id: 'so-exfoliant', h: 196, dx: 0 }] },
  { x: 640, w: 236, h: 118, base: 548, kind: 'block', row: 0, items: [{ id: 'so-brightening', h: 138, dx: -52 }, { id: 'so-soothing', h: 152, dx: 50 }] },
  { x: 900, w: 150, h: 172, base: 548, kind: 'block', row: 0, items: [{ id: 'so-cream', h: 164, dx: 0 }] },
  { x: 300, w: 160, h: 64, base: 612, kind: 'cyl', row: 1, items: [{ id: 'so-cleanser', h: 192, dx: 0 }] },
  { x: 560, w: 250, h: 40, base: 612, kind: 'cyl', row: 1, items: [{ id: 'so-hydrating', h: 124, dx: -56 }, { id: 'so-gel-cream', h: 166, dx: 52 }] },
  { x: 846, w: 140, h: 96, base: 612, kind: 'cyl', row: 1, items: [{ id: 'so-sunscreen', h: 150, dx: 0 }] },
]
const U = (n: number) => `calc(${n} * var(--u))`

function Piece({ p, h, left, bottom, onOpen, i }: { p: Product; h: number; left: number; bottom: number; onOpen: () => void; i: number }) {
  const [hover, setHover] = useState(false)
  const step = STEPS.find((s) => s.id === p.step)!
  return (
    <motion.button
      className="sf-piece"
      style={{ left: U(left), bottom: U(bottom), height: U(h) }}
      onClick={onOpen}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-label={`${brandById(p.brand).name} ${p.name}, ${money(p.price)}. View details`}
      initial={{ y: 40, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ delay: 0.2 + i * 0.07, type: 'spring', stiffness: 120, damping: 18 }}
      whileHover={{ y: -8 }}
    >
      <Img k={p.img} sizes="160px" alt="" />
      <AnimatePresence>
        {hover && (
          <motion.span className="sf-tag" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.3, ease: EASE }}>
            <span className="mono">
              0{step.n} {step.name}
            </span>
            <b>{brandById(p.brand).name}</b>
            <span>{p.short}</span>
            <span className="mono">
              {money(p.price)} · {p.size}
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

/** Nº 04 · The shelf. Sincère's product focus and Baré's restraint, staged as a still life in the same daylight. */
export function Shelf() {
  const [open, setOpen] = useState<Product | null>(null)
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const wallY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])
  const mx = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 18 })
  const back = useTransform(sx, (v) => `${v * -6}px`)
  const front = useTransform(sx, (v) => `${v * -14}px`)

  let n = 0
  return (
    <section
      id="shelf"
      ref={ref}
      className="sf"
      aria-labelledby="sf-title"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        mx.set((e.clientX - r.left) / r.width - 0.5)
      }}
    >
      <motion.div className="sf-wall" style={{ y: wallY }} aria-hidden>
        <Img k="s/d-wall" sizes="100vw" alt="" />
      </motion.div>
      <div className="sf-floor" aria-hidden />

      <div className="sf-copy d-wrap">
        <p className="mono d-k">
          <b>Nº 04</b> The shelf
        </p>
        <h2 id="sf-title" className="d-display sf-title">
          Eight products.
          <br />
          Nothing <em>extra.</em>
        </h2>
        <p className="sf-sub">Every product we stock, at the brand's own price. Select one to see it up close.</p>
      </div>

      <div className="sf-scroll">
        <div className="sf-set">
          {([0, 1] as const).map((row) => (
            <motion.div key={row} className="sf-row" style={{ x: row ? front : back }}>
              {SET.filter((pl) => pl.row === row).map((pl) => (
                <div key={pl.x} className="sf-pl-wrap">
                  <div className={`sf-pl sf-${pl.kind}`} style={{ left: U(pl.x), bottom: U(640 - pl.base), width: U(pl.w), height: U(pl.h) }} />
                  {pl.items.map((it) => {
                    const p = productById(it.id)
                    const i = n++
                    return <Piece key={it.id} p={p} h={it.h} left={pl.x + pl.w / 2 + it.dx} bottom={640 - pl.base + pl.h - (pl.kind === 'cyl' ? 6 : 2)} onOpen={() => setOpen(p)} i={i} />
                  })}
                </div>
              ))}
            </motion.div>
          ))}
        </div>
      </div>
      <p className="mono sf-credit">Wall · Photo Hanna Pad</p>

      {createPortal(<AnimatePresence>{open && <QuickView p={open} onClose={() => setOpen(null)} />}</AnimatePresence>, document.body)}
    </section>
  )
}
