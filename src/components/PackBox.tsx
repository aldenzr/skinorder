import { motion, useReducedMotion } from 'motion/react'
import manifest from '../data/images.json'

/* ── PackBox: checkout, shown as packing the order ─────────
   A small CSS 3D box seen from above. The order's products drop in one by one,
   the lid swings shut on its back hinge, a strip of tape runs across, and a
   tick draws. Real 3D faces (preserve-3d), so the front wall hides the products
   once they are inside. Smooth eases throughout, no springs. */

type Entry = { w: number; h: number; widths: number[] }
const MAN = manifest as Record<string, Entry>
const src = (k: string) => {
  const e = MAN[k]
  return e ? `${import.meta.env.BASE_URL}img/${k}-${e.widths.find((x) => x >= 200) ?? e.widths[0]}.webp` : ''
}

const W = 190 // box width
const H = 104 // wall height
const D = 130 // depth
const DROP: [number, number, number, number] = [0.55, 0, 0.25, 1]
const SOFT: [number, number, number, number] = [0.22, 1, 0.36, 1]

export function PackBox({ keys, onDone }: { keys: string[]; onDone?: () => void }) {
  const reduce = !!useReducedMotion()
  const items = keys.slice(0, 6)
  const n = items.length
  const tDrop = 0.25
  const tLid = tDrop + 0.14 * n + 0.75
  const tTape = tLid + 0.75
  const tTick = tTape + 0.45
  const t = (s: number) => (reduce ? 0 : s)
  const face = (w: number, h: number, transform: string, cls: string) => (
    <div className={'pk-f ' + cls} style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform }} />
  )
  return (
    <div className="pk" aria-hidden>
      <motion.div
        className="pk-shadow"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: t(0.8), ease: SOFT }}
      />
      <motion.div
        className="pk-cam"
        initial={reduce ? false : { y: 24, opacity: 0 }}
        animate={{ y: [24, 0, 0, -6, 0], opacity: 1 }}
        transition={{ y: { duration: t(tTape + 0.6), times: [0, 0.12, 0.85, 0.93, 1], ease: 'easeInOut' }, opacity: { duration: t(0.5) } }}
        onAnimationComplete={() => onDone?.()}
      >
        <div className="pk-box">
          {face(W, D, `rotateX(90deg) translateZ(${-H / 2}px)`, 'pk-in')}
          {face(W, H, `rotateY(180deg) translateZ(${D / 2}px)`, 'pk-in')}
          {face(D, H, `rotateY(-90deg) translateZ(${W / 2}px)`, 'pk-side')}
          {face(D, H, `rotateY(90deg) translateZ(${W / 2}px)`, 'pk-side')}

          {items.map((k, i) => {
            const x = n === 1 ? 0 : -W / 2 + 34 + (i * (W - 68)) / (n - 1)
            const z = (i % 2 ? -1 : 1) * 18
            const r = (i % 2 ? 1 : -1) * (4 + i)
            return (
              <motion.img
                key={k + i}
                className="pk-item"
                src={src(k)}
                alt=""
                style={{ marginLeft: x - 27 }}
                initial={reduce ? false : { y: -260, opacity: 0, rotate: r * 2, z }}
                animate={{ y: 0, opacity: 1, rotate: r, z }}
                transition={{ duration: t(0.75), delay: t(tDrop + i * 0.14), ease: DROP }}
              />
            )
          })}

          {face(W, H, `translateZ(${D / 2}px)`, 'pk-front')}
          <div className="pk-front-mark" style={{ transform: `translateZ(${D / 2 + 0.5}px)` }}>
            Skinorder
          </div>

          {/* the lid, hinged on the back top edge: stands open, then swings shut */}
          <div className="pk-hinge" style={{ transform: `translateY(${-H / 2}px) translateZ(${-D / 2}px)` }}>
            <motion.div
              className="pk-lid"
              style={{ width: W, height: D, marginLeft: -W / 2, top: -D }}
              initial={reduce ? false : { rotateX: 18 }}
              animate={{ rotateX: -90 }}
              transition={{ duration: t(0.8), delay: t(tLid), ease: [0.65, 0, 0.35, 1] }}
            >
              <motion.span
                className="pk-tape"
                initial={reduce ? false : { scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: t(0.45), delay: t(tTape), ease: SOFT }}
              />
            </motion.div>
          </div>
        </div>
      </motion.div>
      <svg className="pk-tick" viewBox="0 0 52 52">
        <motion.circle
          cx="26"
          cy="26"
          r="24"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: t(0.6), delay: t(tTick), ease: SOFT }}
        />
        <motion.path
          d="M16 27l7 7 14-15"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: t(0.4), delay: t(tTick + 0.35), ease: SOFT }}
        />
      </svg>
    </div>
  )
}

/** how long the packing takes before the thank-you copy should appear */
export const packTime = (n: number) => 0.25 + 0.14 * Math.min(6, n) + 0.75 + 0.75 + 0.45 + 0.8
