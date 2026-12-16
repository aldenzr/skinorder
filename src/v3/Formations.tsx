import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useVelocity } from 'motion/react'
import { PRODUCTS, type StepId } from '../data/catalog'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'

/* ── Why Skinorder: from too many to one box ──────────────────
   Editorial frame: label and opening line top left, counter top right, a thin
   circle at the centre with four annotated notes on leader lines, dot nav at the
   left edge, the title bottom left and the current word set large bottom right. The 3D card system plays inside the circle.
   A pinned, scroll-driven 3D card system. Cards start as a loose cloud
   flying past the camera, then lock into a turning carousel, a ring,
   a tilted grid and finally a single stack. Every card is a real
   product or one of our photographs. CSS 3D only, no WebGL. */

const STAGES = [
  { word: 'Too many', line: 'Most shelves are full of maybes: a dozen bottles, half of them doing the same job.' },
  { word: 'Five brands', line: "We start with five brands we trust: KraveBeauty, Paula's Choice, BYOMA, Dr.Jart+ and Supergoop!" },
  { word: 'Eight products', line: 'From them, eight products. Real packaging, real prices, nothing doubled up.' },
  { word: 'Four steps', line: 'Arranged in four steps, thin to thick: cleanse, treat, hydrate, protect.' },
  { word: 'One box', line: 'Packed in one box, in the order you use them. Refilled when it runs out.' },
]

const TINT: Record<StepId, string> = {
  cleanse: 'linear-gradient(160deg, #f3fbf7, #d7f1e6 55%, #e9e4fb)',
  treat: 'linear-gradient(160deg, #f7f3ff, #e2d9fb 55%, #fbe3ef)',
  hydrate: 'linear-gradient(160deg, #f3f8ff, #d8e6fa 55%, #e4f6f4)',
  protect: 'linear-gradient(160deg, #fff8f1, #fbe5d4 55%, #fdeef3)',
}
const PHOTOS = ['s/d-skin', 's/tex-gel', 's/d-glow', 's/tex-serum', 's/d-neck', 's/tex-cream', 's/d-arm', 's/tex-lotion', 's/d-profile', 's/d-hero', 's/d-leaf', 's/d-night']
const CARDS: { k: string; tint?: string }[] = []
for (let i = 0; i < 28; i++) {
  if (i % 7 === 3 || i % 7 === 6 || i % 7 === 0) {
    const p = PRODUCTS[CARDS.filter((c) => c.tint).length % PRODUCTS.length]
    CARDS.push({ k: p.img, tint: TINT[p.step] })
  } else CARDS.push({ k: PHOTOS[CARDS.filter((c) => !c.tint).length % PHOTOS.length] })
}
const N = CARDS.length

/* deterministic scatter */
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return x - Math.floor(x)
}

interface Pose {
  x: number
  y: number
  z: number
  rx: number
  ry: number
  rz: number
  s: number
  o: number
}
interface Frame {
  cards: Pose[]
  stage: { rx: number; ry: number; rz: number }
}

const wrap = (v: number, a: number, b: number) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a))
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function formation(f: number, t: number, U: number): Frame {
  const cards: Pose[] = []
  for (let i = 0; i < N; i++) {
    let p: Pose
    if (f === 0) {
      // a loose cloud flying slowly towards the camera
      const z = wrap(-2400 * U + rnd(i, 3) * 2900 * U + t * 90 * U, -2400 * U, 500 * U)
      const fade = smooth(-2400 * U, -1700 * U, z) * (1 - smooth(250 * U, 500 * U, z))
      p = { x: (rnd(i, 1) - 0.5) * 1900 * U, y: (rnd(i, 2) - 0.5) * 1100 * U, z, rx: (rnd(i, 4) - 0.5) * 70, ry: (rnd(i, 5) - 0.5) * 80, rz: (rnd(i, 6) - 0.5) * 50, s: 1, o: fade }
    } else if (f === 1) {
      // a turning carousel
      const a = (i / N) * 360 + t * 9
      const R = 440 * U
      p = { x: R * Math.sin((a * Math.PI) / 180), y: (i % 2 ? 1 : -1) * 6 * U, z: R * Math.cos((a * Math.PI) / 180), rx: 0, ry: a, rz: 0, s: 1, o: 1 }
    } else if (f === 2) {
      // two concentric rings facing you, turning opposite ways
      const inner = i < 10
      const n = inner ? 10 : N - 10
      const j = inner ? i : i - 10
      const a = (j / n) * 360 + (inner ? -t * 14 : t * 8)
      const R = (inner ? 185 : 365) * U
      p = { x: R * Math.sin((a * Math.PI) / 180), y: -R * Math.cos((a * Math.PI) / 180), z: inner ? 40 * U : 0, rx: 0, ry: 0, rz: a, s: inner ? 0.62 : 0.78, o: 1 }
    } else if (f === 3) {
      // a tilted wall, four rows deep, drifting sideways
      const cols = 7
      const c = i % cols
      const r = Math.floor(i / cols)
      const span = cols * 200 * U
      p = { x: wrap((c - 3) * 200 * U + t * 26 * U + (r % 2) * 100 * U, -span / 2, span / 2), y: (r - 1.5) * 245 * U, z: 0, rx: 0, ry: 0, rz: 0, s: 1, o: 1 }
    } else {
      // one stack, fanned a little
      const k = i - N / 2
      p = { x: k * 5 * U, y: -k * 4 * U, z: k * 9 * U, rx: 0, ry: 0, rz: Math.sin(i * 1.7) * 5 + k * 0.5, s: 1.5, o: 1 }
    }
    cards.push(p)
  }
  const stage = [
    { rx: 0, ry: 0, rz: 0 },
    { rx: -12, ry: 0, rz: -7 },
    { rx: 0, ry: 0, rz: 0 },
    { rx: 52, ry: 0, rz: -28 },
    { rx: 12, ry: -26, rz: 0 },
  ][f]
  return { cards, stage }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/* shortest path for angles, so a carousel card doesn't unwind a full turn */
const lerpA = (a: number, b: number, t: number) => {
  const d = ((((b - a) % 360) + 540) % 360) - 180
  return a + d * t
}

export function Formations() {
  const sec = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const reduce = useReducedMotion()
  const { scrollYProgress, scrollY } = useScroll({ target: sec, offset: ['start start', 'end end'] })
  const vel = useVelocity(scrollY)
  const [active, setActive] = useState(0)
  const pos = useRef(0)
  const fast = useRef(0)
  const near = useInView(sec, { margin: '300px 0px' })

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    pos.current = v
    const a = Math.min(STAGES.length - 1, Math.max(0, Math.round(v * (STAGES.length - 1))))
    setActive((x) => (x === a ? x : a))
  })
  useMotionValueEvent(vel, 'change', (v) => {
    fast.current = reduce ? 0 : Math.min(1, Math.abs(v) / 1500)
  })

  useEffect(() => {
    if (!near) return
    let raf = 0
    const t0 = performance.now()
    let prev = t0
    // eased copy of the scroll position: cards glide to where the page is instead of stepping with each wheel tick
    let cur = pos.current
    let lean = 0
    const tick = (now: number) => {
      const el = stage.current
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      if (el) {
        const W = el.clientWidth
        const U = Math.max(0.34, Math.min(1, W / 1100))
        const t = reduce ? 0 : (now - t0) / 1000
        const before = cur
        cur = reduce ? pos.current : cur + (pos.current - cur) * (1 - Math.exp(-dt * 7))
        const s = cur * (STAGES.length - 1)
        const k = Math.min(STAGES.length - 2, Math.floor(s))
        const m = smooth(0.2, 0.8, s - k)
        const A = formation(k, t, U)
        const B = formation(k + 1, t, U)
        // the whole system leans into fast scrolling and settles back: inertia, with transforms only
        const target = reduce ? 0 : Math.max(-1, Math.min(1, ((cur - before) / Math.max(dt, 0.001)) * 2.2)) * fast.current
        lean += (target - lean) * Math.min(1, dt * 6)
        const rx = lerp(A.stage.rx, B.stage.rx, m) + lean * 8
        el.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${lerp(A.stage.ry, B.stage.ry, m).toFixed(2)}deg) rotateZ(${lerp(A.stage.rz, B.stage.rz, m).toFixed(2)}deg)`
        for (let i = 0; i < N; i++) {
          const c = cards.current[i]
          if (!c) continue
          // cards travel one after another, not all at once
          const q = smooth((i / N) * 0.4, 0.6 + (i / N) * 0.4, m)
          const a = A.cards[i]
          const b = B.cards[i]
          c.style.transform = `translate3d(${lerp(a.x, b.x, q).toFixed(1)}px,${lerp(a.y, b.y, q).toFixed(1)}px,${lerp(a.z, b.z, q).toFixed(1)}px) rotateY(${lerpA(a.ry, b.ry, q).toFixed(1)}deg) rotateX(${lerp(a.rx, b.rx, q).toFixed(1)}deg) rotateZ(${lerpA(a.rz, b.rz, q).toFixed(1)}deg) scale(${lerp(a.s, b.s, q).toFixed(3)})`
          const o = lerp(a.o, b.o, q)
          const os = o > 0.995 ? '1' : o.toFixed(2)
          if (c.style.opacity !== os) c.style.opacity = os
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduce, near])

  const goTo = (i: number) => {
    const el = sec.current!
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + (span * i) / (STAGES.length - 1), behavior: reduce ? 'auto' : 'smooth' })
  }

  const NOTES = ['tl', 'tr', 'bl', 'br'] as const

  return (
    <section ref={sec} className="of3 wy" id="about" aria-labelledby="of3-title">
      <div className="of3-pin">
        <span className="wy-ring" aria-hidden />
        <div className="of3-view" aria-hidden>
          <div className="of3-stage" ref={stage}>
            {CARDS.map((c, i) => (
              <div
                key={i}
                className={'of3-card' + (c.tint ? ' is-prod' : '')}
                ref={(el) => {
                  cards.current[i] = el
                }}
              >
                <div className="of3-face" style={c.tint ? { background: c.tint } : undefined}>
                  <Img k={c.k} sizes="180px" alt="" loading="eager" decoding="async" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <header className="wy-head">
          <p className="wy-label">Why Skinorder</p>
          <p className={'wy-intro' + (active === 0 ? ' is-on' : '')}>{STAGES[0].line}</p>
        </header>

        <h2 id="of3-title" className="wy-title">
          <span>From too many</span> <span>to one box</span>
        </h2>

        {/* the other four steps, annotated round the circle; the current one lights up */}
        {STAGES.slice(1).map((s, n) => (
          <div key={s.word} className={`wy-note wy-${NOTES[n]}` + (active === n + 1 ? ' is-on' : active > n + 1 ? ' is-past' : '')}>
            <span className="wy-lead" aria-hidden />
            <b>
              0{n + 2} {s.word}
            </b>
            <p>{s.line}</p>
          </div>
        ))}

        <p className="wy-count" aria-hidden>
          <b>0{active + 1}</b> / 0{STAGES.length}
        </p>

        <nav className="wy-nav" aria-label="Why Skinorder, step by step">
          <ol>
            {STAGES.map((s, i) => (
              <li key={s.word}>
                <button className={i === active ? 'is-on' : ''} onClick={() => goTo(i)} aria-current={i === active ? 'step' : undefined}>
                  <span className="wy-nav-t">{s.word}</span>
                  <span className="wy-nav-d" aria-hidden />
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="wy-word" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={active} initial={{ opacity: 0, y: '0.35em' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '-0.25em' }} transition={{ duration: 0.45, ease: EASE }}>
              {STAGES[active].word}
            </motion.p>
          </AnimatePresence>
          {/* small screens: the notes are hidden, so the current line sits under the word */}
          <p className="wy-line-m">{STAGES[active].line}</p>
        </div>
      </div>
    </section>
  )
}
