import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId, type Product, type StepId } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'
import { Glyph } from './Glyph'

const NOTE: Record<ConcernId, string> = {
  breakouts: 'Clogged pores, spots that keep coming back',
  dullness: 'Tired, uneven, no light in it',
  dryness: 'Tight after washing, flaky by noon',
  redness: 'Flushes easily, reacts to most things',
}

/* ── The orbit ─────────────────────────────────────────────
   Hero A's orbit in true perspective: a ring around the face, seen from
   slightly above. The morning routine stands on the far side of the ring;
   picking a concern turns the ring once, carrying every product round in
   front of the face, and the new Treat product drops into place.
   Angles: 0° is nearest the viewer, 90° the viewer's left, 180° behind the head. */
const SLOT: Record<StepId, number> = { cleanse: 104, treat: 137, hydrate: 223, protect: 256 }
const SLOT_M: Record<StepId, number> = { cleanse: 96, treat: 122, hydrate: 238, protect: 264 }
const STOP: Record<ConcernId, number> = { breakouts: 49, dullness: 15, dryness: -15, redness: -49 }
const HEIGHT: Record<string, number> = {
  'so-cleanser': 190,
  'so-exfoliant': 214,
  'so-brightening': 150,
  'so-hydrating': 150,
  'so-soothing': 158,
  'so-gel-cream': 168,
  'so-cream': 160,
  'so-sunscreen': 160,
}

interface Geo {
  W: number
  mobile: boolean
  R: number
  cx: number
  cy: number
  E: number // camera elevation, degrees
  P: number // perspective distance
  k: number // product size factor
  face: { w: number; left: number; top: number }
}

const rad = (d: number) => (d * Math.PI) / 180
function proj(phi: number, g: Geo) {
  const a = rad(phi)
  const X = -g.R * Math.sin(a)
  const Z = g.R * Math.cos(a)
  const z = Z * Math.cos(rad(g.E))
  const s = g.P / (g.P - z)
  return { x: g.cx + X * s, y: g.cy + Z * Math.sin(rad(g.E)) * s, s, z }
}

/* Face cutout: 2400 × 1976. Centre of the face sits at 51.5% across; brows at 33%, chin at 71%. */
const FACE_RATIO = 1976 / 2400
function geometry(W: number): Geo {
  const mobile = W < 700
  const fw = mobile ? W * 1.7 : Math.min(W * 0.8, 1120)
  const face = { w: fw, left: W / 2 - fw * 0.515, top: 0 }
  const fh = fw * FACE_RATIO
  const R = mobile ? W * 0.47 : W / 2 - 1
  const E = mobile ? 21 : 16
  // the ring passes behind the head at the brows and in front just under the chin
  const cy = face.top + fh * (mobile ? 0.6 : 0.58)
  return { W, mobile, R, cx: W / 2, cy, E, P: W * (mobile ? 3.2 : 2.6), k: mobile ? 0.42 : Math.min(1, W / 1360) * 0.82, face }
}

function useGeo() {
  const ref = useRef<HTMLDivElement>(null)
  const [g, setG] = useState<Geo | null>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(() => setG(geometry(el.clientWidth)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, g] as const
}

function ringPaths(g: Geo) {
  let back = ''
  let front = ''
  let prevFront: boolean | null = null
  for (let d = 0; d <= 360; d += 2) {
    const p = proj(d, g)
    const isFront = p.z >= 0
    const pt = `${p.x.toFixed(1)} ${p.y.toFixed(1)}`
    if (isFront) front += (prevFront === true ? ' L' : ' M') + pt
    else back += (prevFront === false ? ' L' : ' M') + pt
    // close tiny gaps where the halves meet
    if (prevFront !== null && prevFront !== isFront) {
      if (isFront) back += ' L' + pt
      else front += ' L' + pt
    }
    prevFront = isFront
  }
  return { back, front }
}

function Standing({ p, phi, rot, g, n }: { p: Product; phi: number; rot: MotionValue<number>; g: Geo; n: number }) {
  const x = useTransform(rot, (r) => proj(phi + r, g).x)
  const y = useTransform(rot, (r) => proj(phi + r, g).y)
  const scale = useTransform(rot, (r) => proj(phi + r, g).s)
  // in front of the face (z-index 3) only while it is on the near half of the ring
  const zIndex = useTransform(rot, (r) => (proj(phi + r, g).z > 0 ? 5 : 1))
  const h = (HEIGHT[p.id] ?? 160) * g.k
  return (
    <motion.div className="oh-item" style={{ x, y, zIndex }}>
      <motion.div className="oh-item-in" style={{ scale }}>
        <span className="oh-shadow" />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={p.id}
            className="oh-prod"
            initial={{ y: -160, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0, transition: { duration: 0.35, ease: EASE } }}
            transition={{ type: 'spring', stiffness: 170, damping: 15, mass: 0.9, delay: 0.9 }}
          >
            <Img k={p.img} sizes="140px" alt="" style={{ height: h, width: 'auto' }} />
          </motion.div>
        </AnimatePresence>
        {!g.mobile && <span className="oh-step">0{n}</span>}
      </motion.div>
    </motion.div>
  )
}

function Orbit({ concern, active, g }: { concern: ConcernId; active: boolean; g: Geo }) {
  const reduce = useReducedMotion()
  const rot = useMotionValue(0)
  const routine = buildRoutine(concern, 'am')
  const slots = g.mobile ? SLOT_M : SLOT
  const base = useRef(0)

  useEffect(() => {
    if (reduce) return
    let drift: ReturnType<typeof animate> | null = null
    const sway = () => {
      drift = animate(rot, [base.current - 5, base.current + 5], { duration: 7, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' })
    }
    if (!active) {
      sway()
      return () => drift?.stop()
    }
    // one full turn: every product passes in front of the face, then settles where it was
    base.current -= 360
    const spin = animate(rot, base.current, { type: 'spring', stiffness: 22, damping: 10, mass: 1.2, onComplete: sway })
    return () => {
      spin.stop()
      drift?.stop()
    }
  }, [active, concern, reduce, rot])

  return (
    <>
      {routine.map((s) => s.product && <Standing key={s.step.id} p={s.product} phi={slots[s.step.id]} rot={rot} g={g} n={s.step.n} />)}
    </>
  )
}

/** Hero A: four concerns on the orbit; the light on the face and the routine on the ring answer the pick. */
export function Hero3() {
  const { picked, setPicked, openConsult } = useStore()
  const [stage, g] = useGeo()
  const show: ConcernId = picked ?? 'breakouts'
  const sum = routineSummary(show, 'am')
  const routine = buildRoutine(show, 'am')
  const name = CONCERNS.find((c) => c.id === show)!.name
  const ring = g ? ringPaths(g) : null

  const stops = (
    <ConcernPicker
      value={picked}
      onChange={setPicked}
      label="What is your skin doing?"
      className="oh-stops"
      chipClass="oh-stop"
      renderChip={(c, sel) => {
        return (
          <span className={'oh-stop-in' + (sel ? ' is-on' : '') + (picked && !sel ? ' is-off' : '')}>
            <span className="oh-glyph">
              <Glyph c={c.id} size={g?.mobile ? 22 : 28} />
            </span>
            <span className="oh-stop-name">{c.name}</span>
            <span className="oh-stop-note">{NOTE[c.id]}</span>
          </span>
        )
      }}
    />
  )

  return (
    <section className="oh" id="top" aria-labelledby="oh-title" data-c={picked ?? 'none'}>
      <div className="oh-head">
        <h1 id="oh-title" className="o-h1">
          {['Pick your skin.', 'Get your steps.'].map((l, i) => (
            <span className="o-line" key={i}>
              <motion.span initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.15 + i * 0.1, duration: 1.1, ease: EASE }}>
                {l}
              </motion.span>
            </span>
          ))}
        </h1>
        <div className="oh-sub" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={picked ?? 'none'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4, ease: EASE }}>
              {picked ? (
                <>
                  Your {name.toLowerCase()} morning:{' '}
                  {[...new Set(routine.filter((s) => s.product).map((s) => brandById(s.product!.brand).name))].join(', ')}
                  . {sum.count} products, {money(sum.total)}.
                </>
              ) : (
                "Tell us what's bothering your skin. We'll build your morning and night routine from our own line, step by step."
              )}
            </motion.p>
          </AnimatePresence>
        </div>
        <motion.div className="oh-cta" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.8, ease: EASE }}>
          <a href="#shelf" className="o-pill o-pill-line oh-cta-shop">
            Browse all eight products
          </a>
          <button className="o-pill o-pill-dark" onClick={() => openConsult(picked ? { concern: picked } : {})}>
            {picked ? `Build my ${name.toLowerCase()} routine` : 'Build my routine'}
          </button>
        </motion.div>
        <p className="o-fine">Four questions · About two minutes · No account needed</p>
      </div>

      <div className="oh-stage" ref={stage} style={g ? { height: g.mobile ? g.face.w * FACE_RATIO * 0.9 : g.face.w * FACE_RATIO * 0.97 } : undefined}>
        {g && ring && (
          <>
            <svg className="oh-ring oh-ring-back" width={g.W} height="100%" aria-hidden>
              <path d={ring.back} />
            </svg>
            <motion.div
              className="oh-face"
              style={{ width: g.face.w, left: g.face.left, top: g.face.top }}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.6, ease: EASE, delay: 0.2 }}
            >
              <Img k="f/face-front" sizes={g.mobile ? '210vw' : '80vw'} alt="Portrait of a woman with bare skin, looking straight ahead" priority />
              <div className="oh-light" aria-hidden>
                <span className="oh-light-band" />
                <AnimatePresence>
                  <motion.span
                    key={picked ?? 'none'}
                    className="oh-light-sweep"
                    initial={{ y: '-60%', opacity: 0 }}
                    animate={{ y: '60%', opacity: [0, 1, 0] }}
                    transition={{ duration: 1.8, ease: EASE }}
                  />
                </AnimatePresence>
              </div>
            </motion.div>
            <svg className="oh-ring oh-ring-front" width={g.W} height="100%" aria-hidden>
              <path d={ring.front} />
            </svg>
            <div className="oh-orbit" aria-hidden>
              <Orbit concern={show} active={!!picked} g={g} />
            </div>
            {!g.mobile && (
              <div
                className="oh-stops-d"
                style={Object.fromEntries(
                  CONCERNS.flatMap((c, i) => {
                    const pt = proj(STOP[c.id], g)
                    return [
                      [`--x${i}`, pt.x + 'px'],
                      [`--y${i}`, pt.y + 'px'],
                    ]
                  }),
                )}
              >
                {stops}
              </div>
            )}
          </>
        )}
      </div>
      {g?.mobile && <div className="oh-stops-m">{stops}</div>}
    </section>
  )
}
