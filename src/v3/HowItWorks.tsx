import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { PRODUCTS, STEPS, brandById, money } from '../data/catalog'
import { Img } from '../lib/Img'
import { useStore } from '../state/store'

/* ── How it works · review prototype (Cleanse only) ─────────────────────────
   One continuous, scroll-driven shot. The product's path is not hand-tuned: the jar in the
   reference was tracked frame by frame (centre and size), and each move below replays that
   measured curve (PROF_*), so the speeds, holds and overlaps follow the reference.
   ref 0.3–0.5 s  the gel drops sink away; the word fades to a tint
   ref 0.4–1.1 s  the cap rises, the tube comes down; they meet, and the product settles
   ref 1.8–2.4 s  the tube rises and draws back to 0.68; four facts come out from behind it
   ref 3.2–4.1 s  the facts blur away; the tube slides right and shrinks into a pale circle
                  while the four steps rise in on the left
   Transform, opacity and small-element filter only. */

const N = 73 // body frames: the tube turns -45° → +20°, cap rendered once
const P = PRODUCTS.find((x) => x.id === 'so-cleanser')!
const S = STEPS[0]
const BASE = `${import.meta.env.BASE_URL}img/hiw/so-cleanser/`
const frame = (k: number) => `${BASE}${String(k).padStart(2, '0')}.webp`
const DROP = (k: number) => `${import.meta.env.BASE_URL}img/hiw/drop${k}.webp`

type Key = [number, number]
/** Monotone cubic (Fritsch–Carlson) through the keys, flat at both ends: no overshoot, no kinks. */
function curve(keys: Key[]) {
  const n = keys.length
  const x = keys.map((k) => k[0]), y = keys.map((k) => k[1])
  const d: number[] = [], m: number[] = new Array(n).fill(0)
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i])
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) continue
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return (v: number) => {
    if (v <= x[0]) return y[0]
    if (v >= x[n - 1]) return y[n - 1]
    let i = 0
    while (v > x[i + 1]) i++
    const h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1]
  }
}
/* progress profiles measured from the reference (time share → distance share) */
const PROF_B: Key[] = [[0, 0], [0.07, 0.08], [0.21, 0.24], [0.36, 0.48], [0.5, 0.73], [0.64, 0.84], [0.79, 0.94], [1, 1]]
const PROF_F: Key[] = [[0, 0], [0.1, 0.08], [0.22, 0.24], [0.34, 0.51], [0.46, 0.67], [0.58, 0.82], [0.7, 0.9], [1, 1]]
/** keys for a move from v0 to v1 between p0 and p1 that follows a measured profile */
const seg = (p0: number, p1: number, v0: number, v1: number, prof: Key[]): Key[] =>
  prof.map(([t, d]) => [p0 + (p1 - p0) * t, v0 + (v1 - v0) * d])
/* scene windows (scroll share): ref seconds mapped 1:1, 0.1 s → 0, 4.8 s → 1 */
const B0 = 0.35, B1 = 0.5 // benefits
/* the resting scene: on from 0.8 (the circle has landed, the tube is in its last few px), off below 0.77 */
const REST_ON = 0.8, REST_OFF = 0.77
const CIRCLE_X = 20 // vw from centre: where the circle and the settled tube share a centre (desktop)
const F0 = 0.665, F1 = 0.84 // final

/** The same as a number (for the frame index). */
function useKeysN(p: MotionValue<number>, keys: Key[], still?: number) {
  const f = useMemo(() => curve(keys), [JSON.stringify(keys)]) // eslint-disable-line react-hooks/exhaustive-deps
  return useTransform(p, (v) => (still !== undefined ? still : f(v)))
}
/** A motion value that follows `keys` along the scroll; `unit` appended for CSS lengths. */
function useKeys(p: MotionValue<number>, keys: Key[], unit = '', still?: number) {
  const f = useMemo(() => curve(keys), [JSON.stringify(keys)]) // eslint-disable-line react-hooks/exhaustive-deps
  return useTransform(p, (v) => (still !== undefined ? still : f(v)) + unit)
}

/** The tube's body: scroll-scrubbed turn, all frames decoded up front, the two nearest blended on a canvas. */
function Body({ pos }: { pos: MotionValue<number> }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const poster = useRef<HTMLImageElement>(null)
  const imgs = useRef<HTMLImageElement[] | null>(null)
  const drawn = useRef(-1)
  const draw = (v: number) => {
    const c = cv.current, im = imgs.current
    if (!c || !im || Math.abs(v - drawn.current) < 0.01) return
    drawn.current = v
    const i = Math.min(N - 2, Math.max(0, Math.floor(v))), f = Math.min(1, Math.max(0, v - i))
    const g = c.getContext('2d')!
    g.clearRect(0, 0, c.width, c.height)
    g.globalAlpha = 1
    g.drawImage(im[i], 0, 0)
    if (f > 0.02) {
      g.globalAlpha = f
      g.drawImage(im[i + 1], 0, 0)
    }
  }
  useMotionValueEvent(pos, 'change', draw)
  useEffect(() => {
    const el = cv.current
    if (!el) return
    let gone = false
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        const list = Array.from({ length: N }, (_, k) => {
          const im = new Image()
          im.src = frame(k)
          return im
        })
        Promise.all(list.map((im) => im.decode()))
          .then(() => {
            if (gone || !cv.current) return
            cv.current.width = list[0].naturalWidth
            cv.current.height = list[0].naturalHeight
            imgs.current = list
            drawn.current = -1
            draw(pos.get())
            cv.current.style.visibility = 'visible'
            if (poster.current) poster.current.style.visibility = 'hidden'
          })
          .catch(() => {})
      },
      { rootMargin: '150% 0px' },
    )
    io.observe(el)
    return () => {
      gone = true
      io.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <>
      <img ref={poster} className="hw-layer" src={frame(40)} alt={`Skinorder ${P.name}`} />
      <canvas ref={cv} className="hw-layer" aria-hidden style={{ visibility: 'hidden' }} />
    </>
  )
}

/** A blur that follows `keys` (px), for the motion blur on fast passages. */
function useBlur(p: MotionValue<number>, keys: Key[], still: boolean) {
  const f = useMemo(() => curve(keys), [JSON.stringify(keys)]) // eslint-disable-line react-hooks/exhaustive-deps
  return useTransform(p, (v) => {
    const b = still ? 0 : f(v)
    return b > 0.15 ? `blur(${b.toFixed(2)}px)` : 'none'
  })
}

/* ── the circles: pale glass bubbles with a picture inside, like the reference's ingredient icons ── */
/** the tube itself, small: cap and body frame stacked in one box */
function MiniTube() {
  return (
    <span className="hw-mini">
      <img src={`${BASE}cap.webp`} alt="" />
      <img src={frame(40)} alt="" />
    </span>
  )
}
function Bubble({ k, cls = '' }: { k: string; cls?: string }) {
  let inner
  if (k === 'drop') inner = <img className="hw-cut" src={DROP(0)} alt="" />
  else if (k === 'tube') inner = <MiniTube />
  else if (k === 'daynight')
    inner = (
      <span className="hw-split">
        <Img k="s/r-morning" sizes="120px" alt="" />
        <Img k="s/r-night" sizes="120px" alt="" />
      </span>
    )
  else inner = <Img k={k} sizes="120px" alt="" />
  return (
    <span className={'hw-bub ' + cls} data-k={k} aria-hidden>
      {/* hw-bub-in: the picture; in the resting scene it shifts a hair against the tilt, like curved glass */}
      <span className="hw-bub-in">{inner}</span>
    </span>
  )
}
const FACTS = [
  { t: S.name, d: 'Step one', k: 'drop' },
  { t: 'Gel', d: 'Texture', k: 's/tex-gel' },
  { t: S.when, d: 'When to use it', k: 'daynight' },
  { t: P.size, d: 'Size', k: 'tube' },
]
/* where each settles, from the stage centre (vw, vh): a wide horseshoe open at the top, as in the reference;
   the side pair level with the tube, the lower pair under it */
const ARC = {
  desk: [[-30, -11], [-15, 25], [15, 25], [30, -11]] as const,
  phone: [[-29, 5], [-16, 27], [16, 27], [29, 5]] as const,
}
const TUBE_Y = { desk: -14, phone: -17 } // where the tube sits (vh) while the facts are out

function Fact({ p, i, phone, still }: { p: MotionValue<number>; i: number; phone: boolean; still: boolean }) {
  const [fx, fy] = (phone ? ARC.phone : ARC.desk)[i]
  const ty = phone ? TUBE_Y.phone : TUBE_Y.desk
  // ref 1.97–2.4 s: bubble and words leave together from behind the tube while it is still rising,
  // half size and soft; the side pair first, the lower pair from right behind it a beat later
  const a = i === 0 || i === 3 ? 0.384 : 0.392
  const e = a + 0.1
  // ref 3.45–3.67 s: they wash out where they stand as the circle rises; the lower pair first
  const z = i === 1 || i === 2 ? 0.712 : 0.735
  const from: [number, number] = [-fx * 0.85, (ty - fy) * 0.85]
  const x = useKeys(p, seg(a, e, from[0], 0, PROF_B), 'vw', still ? 0 : undefined)
  const y = useKeys(p, seg(a, e, from[1], 0, PROF_B), 'vh', still ? 0 : undefined)
  const s = useKeys(p, [...seg(a, e, 0.6, 1, PROF_B), [z, 1], [z + 0.03, 0.97]], '', still ? 1 : undefined)
  const o = useKeys(p, [[a, 0], [a + 0.025, 1], [z, 1], [z + 0.03, 0]], '', still ? 1 : undefined)
  const f = useBlur(p, [[a, 10], [a + 0.07, 0], [z, 0], [z + 0.03, 8]], still)
  return (
    <motion.div className="hw-fact" style={{ left: `calc(50% + ${fx}vw)`, top: `calc(50% + ${fy}vh)`, x, y, scale: s, opacity: o, filter: f }}>
      <Bubble k={FACTS[i].k} />
      <span className="hw-fact-t">{FACTS[i].t}</span>
      <span className="hw-fact-d">{FACTS[i].d}</span>
    </motion.div>
  )
}

/* ── final: the four steps with a picture bubble each, alternating sides as in the reference;
   ref 3.53–3.95 s the list rises from below the fold, the lower items further behind, and opens out as it settles ── */
const STEP_PIC = ['s/hands', 's/tex-serum', 's/tex-cream', 's/d-leaf']
function Step({ p, i, still }: { p: MotionValue<number>; i: number; still: boolean }) {
  const a = 0.72 + i * 0.006
  const e = 0.81 + i * 0.008
  const y = useKeys(p, seg(a, e, 58 + i * 14, 0, PROF_F), 'vh', still ? 0 : undefined)
  const o = useKeys(p, [[a, 0], [a + 0.03, 1]], '', still ? 1 : undefined)
  const f = useBlur(p, [[a, 10], [e - 0.025, 0]], still)
  const st = STEPS[i]
  return (
    <motion.li className={(i === 0 ? 'is-on' : '') + (i % 2 ? ' is-flip' : '')} style={{ y, opacity: o, filter: f }}>
      <Bubble k={STEP_PIC[i]} cls="is-sm" />
      <span className="hw-step-tx">
        <span className="hw-step-n">0{st.n}</span>
        <span className="hw-step-t">{st.name}</span>
      </span>
    </motion.li>
  )
}

/* gel drops: [image, left %, top %, width vw, depth]; depth < 1 behind the word, > 1 in front */
const DROPS: [number, number, number, number, number][] = [
  [0, 15, 24, 8, 0.55],
  [2, 80, 20, 5.5, 0.6],
  [1, 33, 10, 6, 0.7],
  [1, 63, 60, 15, 1.4],
  [0, 6, 64, 19, 1.9],
  [2, 90, 70, 9, 1.25],
  [0, 46, 84, 11, 1.6],
]
function Drop({ p, d, i, still }: { p: MotionValue<number>; d: (typeof DROPS)[number]; i: number; still: boolean }) {
  const [k, l, t, w, z] = d
  const side = l < 50 ? -1 : 1
  const ph = (i * 0.37) % 1
  // idle: each drifts on its own phase; then all sink together, the near ones further, faster and softer
  const y = useKeys(p, [[0, 0], [0.025, -2 * z - ph], [0.04, -2.4 * z], [0.105, 95 + 30 * z]], 'vh', still ? 0 : undefined)
  const o = useKeys(p, [[0, 1], [0.07, 1], [0.1, 0]], '', still ? 0 : undefined)
  const x = useKeys(p, [[0, 0], [0.04, side * (0.6 + ph)], [0.1, side * 6 * z]], 'vw', still ? 0 : undefined)
  const r = useKeys(p, [[0, 0], [0.04, side * (3 + 4 * ph)], [0.1, side * 26 * z]], 'deg', still ? 0 : undefined)
  const s = useKeys(p, [[0, 1], [0.04, 1], [0.1, 1 + 0.18 * (z - 1)]], '', still ? 1 : undefined)
  const f = useBlur(p, [[0, z > 1.6 ? 3 : z < 0.65 ? 1.2 : 0], [0.04, z > 1.6 ? 3 : z < 0.65 ? 1.2 : 0], [0.075, 2 + 4 * z], [0.1, 2 + 4 * z]], still)
  return (
    <motion.img
      className={'hw-drop' + (z > 1 ? ' is-near' : ' is-far')}
      src={DROP(k)}
      alt=""
      aria-hidden
      style={{ left: `${l}%`, top: `${t}%`, width: `${w}vw`, y, x, rotate: r, scale: s, filter: f, opacity: o }}
    />
  )
}

export function HowItWorks() {
  const sec = useRef<HTMLElement>(null)
  const still = !!useReducedMotion()
  const { addProduct } = useStore()
  const [added, setAdded] = useState(false)
  const [phone, setPhone] = useState(false)
  useEffect(() => {
    const m = window.matchMedia('(max-width: 800px)')
    const on = () => setPhone(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  const { scrollYProgress } = useScroll({ target: sec, offset: ['start start', 'end end'] })
  // heavier and slower than a UI spring: wheel steps melt into one glide, nothing overshoots
  const p = useSpring(scrollYProgress, { stiffness: 60, damping: 22, mass: 0.7 })
  const S0 = still ? 1 : undefined
  const desk = !phone

  /* opening: ref 0–0.3 s the word holds; 0.45–0.9 s it fades to a tint behind the product; gone as the final arrives */
  const wordO = useKeys(p, [[0, 0.95], [0.07, 0.95], [0.17, 0.1], [0.68, 0.1], [0.73, 0]], '', still ? 0.08 : undefined)
  const wordY = useKeys(p, [[0, 0], [0.17, 1.5]], 'vh', still ? 0 : undefined)
  const wordX = useKeys(p, [[0, 1.5], [0.73, -2.5]], 'vw', still ? 0 : undefined)
  const kickO = useKeys(p, [[0, 1], [0.035, 1], [0.07, 0]], '', still ? 0 : undefined)

  // ref 0.4–0.9 s: the two parts arrive fast and soft, hang a moment just apart, then close slowly
  const capY = useKeys(p, [[0.055, 78], [0.1, 9], [0.128, 4.5], [0.17, 0]], 'vh', still ? 0 : undefined)
  const bodyY = useKeys(p, [[0.06, -112], [0.105, -10], [0.128, -5], [0.17, 0]], 'vh', still ? 0 : undefined)
  const capF = useBlur(p, [[0.055, 0], [0.075, 4], [0.11, 0]], still)
  const bodyF = useBlur(p, [[0.06, 0], [0.08, 4], [0.115, 0]], still)
  // body frame (0 = -45°, 72 = +20°): side-on as it comes in, label to you as it settles, then a slow turn on
  const turn = useKeysN(p, [[0.06, 72], [0.17, 43], [0.22, 41], [B0, 39], [B1, 33], [F0, 31], [F1, 22], [1, 20]], still ? 30 : undefined)

  /* the product's whole path; ref 0.5–1.1 s it rises into place and settles, then the measured benefit and final moves */
  const ty = desk ? TUBE_Y.desk : TUBE_Y.phone
  const sB = desk ? 0.68 : 0.6 // benefits size (ref 0.68)
  const sF = desk ? 0.5 : 0.46 // final size (ref 0.27; a tall tube reads smaller, so a little larger)
  const yF = desk ? 0 : -17 // the circle's centre: the tube sits exactly in it
  const prodS = useKeys(p, [[0.06, 1.1], [0.21, 1], ...seg(B0, B1, 1, sB, PROF_B), ...seg(F0, F1, sB, sF, PROF_F), [1, sF]], '', S0)
  const prodY = useKeys(p, [[0.06, 10], [0.128, 2.5], [0.21, 0], ...seg(B0, B1, 0, ty, PROF_B), ...seg(F0, F1, ty, yF, PROF_F), [1, yF]], 'vh', still ? 0 : undefined)
  const prodX = useKeys(p, desk ? [...seg(F0, F1, 0, CIRCLE_X, PROF_F), [1, CIRCLE_X]] : [[0, 0], [1, 0]], 'vw', still ? 0 : undefined)
  // a slight lean into each move, back upright as it lands
  const prodR = useKeys(p, [[0.06, -5], [0.13, -1.5], [0.2, 0], [B0, 0], [0.4, -1.2], [B1, 0], [F0, 0], [0.73, desk ? 3.5 : 0], [0.8, -0.6], [F1, 0], [1, 0]], 'deg', still ? 0 : undefined)
  const floorO = useKeys(p, [[0.15, 0], [0.21, 1], [B0, 1], [0.39, 0]], '', S0)

  /* final: ref 3.55–3.9 s the circle swells in behind the tube */
  // ref 3.5–3.9 s: the big circle rises from below the fold, soft at first, and becomes the stage the tube lands on
  const ringY = useKeys(p, [...seg(0.715, 0.815, 62, 0, PROF_F)], 'vh', still ? 0 : undefined)
  const ringS = useKeys(p, [...seg(0.715, 0.815, 0.86, 1, PROF_F)], '', S0)
  const ringO = useKeys(p, [[0.715, 0], [0.765, 1]], '', S0)
  const ringF = useBlur(p, [[0.715, 14], [0.79, 0]], still)
  const eyeO = useKeys(p, [[0.74, 0], [0.8, 1]], '', S0)
  /* resting scene: once the final scene has arrived, the section gets .is-resting and CSS keyframe loops
     (hiw.css, "resting scene") take over on layers of their own; nothing here drives them frame by frame */
  const [resting, setResting] = useState(false)
  useMotionValueEvent(p, 'change', (v) => {
    if (v >= REST_ON) setResting(true)
    else if (v < REST_OFF) setResting(false)
  })
  useEffect(() => {
    if (p.get() >= REST_ON) setResting(true)
  }, [p])
  const buyO = useKeys(p, [[0.8, 0], [0.86, 1]], '', S0)
  const buyY = useKeys(p, [[0.8, 1.5], [0.87, 0]], 'vh', still ? 0 : undefined)

  return (
    <section ref={sec} className={'hw' + (still ? ' is-still' : '') + (resting && !still ? ' is-resting' : '')} id="order" aria-labelledby="hw-title">
      <div className="hw-stage">
        {DROPS.map((d, i) => (d[4] < 1 ? <Drop key={i} p={p} d={d} i={i} still={still} /> : null))}

        <motion.p className="hw-word" aria-hidden style={{ opacity: wordO, x: wordX, y: wordY }}>
          {S.name}
        </motion.p>
        <motion.p className="hw-kicker" style={{ opacity: kickO }} aria-hidden>
          How it works
        </motion.p>

        <motion.span className="hw-ring" aria-hidden style={{ opacity: ringO, scale: ringS, y: ringY, filter: ringF }}>
          <span className="hw-ring-in" />
        </motion.span>

        <div className="hw-facts">
          {FACTS.map((_, i) => (
            <Fact key={i} p={p} i={i} phone={phone} still={still} />
          ))}
        </div>

        <motion.div className="hw-prod" style={{ x: prodX, y: prodY, scale: prodS, rotate: prodR }}>
          <motion.span className="hw-floor" aria-hidden style={{ opacity: floorO }} />
          {/* resting: a soft shadow under the floating tube (CSS) */}
          <span className="hw-shadow" aria-hidden />
          {/* hw-rig: the resting float (CSS keyframes); the scroll moves its parent and its children, never it */}
          <div className="hw-layer hw-rig">
            <motion.img className="hw-layer hw-cap" src={`${BASE}cap.webp`} alt="" aria-hidden style={{ y: capY, filter: capF }} />
            <motion.div className="hw-layer" style={{ y: bodyY, filter: bodyF }}>
              <Body pos={turn} />
            </motion.div>
            {/* light on the tube while it rests: a soft highlight and shade, masked to its silhouette */}
            <span
              className="hw-layer hw-light"
              aria-hidden
              style={{ WebkitMaskImage: `url(${BASE}cap.webp), url(${frame(21)})`, maskImage: `url(${BASE}cap.webp), url(${frame(21)})` }}
            />
          </div>
        </motion.div>

        {DROPS.map((d, i) => (d[4] > 1 ? <Drop key={i} p={p} d={d} i={i} still={still} /> : null))}

        <div className="hw-end">
          <motion.h2 id="hw-title" className="hw-eyebrow" style={{ opacity: eyeO }}>
            How it works
          </motion.h2>
          <ol className="hw-steps">
            {STEPS.map((_, i) => (
              <Step key={i} p={p} i={i} still={still} />
            ))}
          </ol>
          <motion.button
            className="o-pill o-pill-dark hw-buy"
            style={{ opacity: buyO, y: buyY }}
            onClick={() => {
              addProduct(P.id)
              setAdded(true)
              window.setTimeout(() => setAdded(false), 1600)
            }}
            aria-label={`Add ${brandById(P.brand).name} ${P.name} to bag, ${money(P.price)}`}
          >
            {added ? 'Added' : `Add to bag · ${money(P.price)}`}
          </motion.button>
        </div>
      </div>
    </section>
  )
}
