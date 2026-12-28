/* Reviews · "The Strip".
   One large portrait and a queue of two small ones on a shared baseline; the words sit in the step
   above the queue; a rotated title runs up the left edge. Choosing a small portrait grows it into the
   large frame ("Clip & settle" motion, approved 2026-12-28).
   Review wording, names and concerns: REVIEWS plus three earlier project reviews (see RV6), unchanged.
   The portraits are illustrative (Pexels, free licence); the note under the strip says so. */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition, type Variants } from 'motion/react'
import { REVIEWS } from './Sections3'
import { EASE } from '../lib/motion'
import './reviewsstrip.css'
const typo = (s: string) => s.replace(/'/g, '’')
// where each quote may break: between its natural phrases (display only; the wording is unchanged)
const PHRASES: Record<string, string[]> = {
  'Four steps I can do half asleep.': ['Four steps', 'I can do half asleep.'],
  "I finally threw out six bottles I didn't need.": ['I finally threw out', "six bottles I didn't need."],
  'Every bottle tells me which step it is.': ['Every bottle tells me', 'which step it is.'],
  'I used to buy whatever was trending. Now I own four things, I know the order, and I stopped guessing.': ['I used to buy whatever was trending.', 'Now I own four things, I know the order,', 'and I stopped guessing.'],
  'The night cream is the first moisturiser I have actually finished.': ['The night cream is the first moisturiser', 'I have actually finished.'],
  'Being told which step to skip at night was, oddly, the most useful part.': ['Being told which step to skip at night', 'was, oddly, the most useful part.'],
}
function Quote({ q }: { q: string }) {
  const parts = PHRASES[q] || [q]
  // phrases too long to hold whole on a phone line flow naturally there (desktop still breaks between them)
  const flow = parts.some((t) => t.length > 28)
  return (
    <p className={flow ? 'is-flow' : undefined}>
      {parts.map((t, n) => (
        <Fragment key={n}>
          {n > 0 && ' ' /* the space sits between the phrases, so it survives when they share a line */}
          <span className="rss-ph">
            {n === 0 && '“'}
            {typo(t)}
            {n === parts.length - 1 && '”'}
          </span>
        </Fragment>
      ))}
    </p>
  )
}
// Six reviews: the three on the current site, then three from the project's earlier Reviews section
// (src/sections/Reviews.tsx, marked there as demo copy written for the concept), word for word.
// Priya D. is left out: her line names an ingredient the catalogue does not.
const RV6: { quote: string; name: string; concern: string }[] = [
  ...REVIEWS,
  { quote: 'I used to buy whatever was trending. Now I own four things, I know the order, and I stopped guessing.', name: 'Maya R.', concern: 'Breakouts' },
  // first sentence only: the second mentioned an order card in the box, which is not confirmed
  { quote: 'The night cream is the first moisturiser I have actually finished.', name: 'Lena K.', concern: 'Dryness' },
  { quote: 'Being told which step to skip at night was, oddly, the most useful part.', name: 'Sam O.', concern: 'Redness' },
]
const N = RV6.length
const pad = (n: number) => String(n).padStart(2, '0')

// one portrait per review, in RV6 order (Pexels, free licence):
// Betül Üstün, bishenova, Beth Swart, Jorge Ortiz, Anna Shvets, BYB BYB
const PHOTOS = ['41470384', '35696293', '10260754', '30390637', '5012108', '20603350']
const PHOTO_POS = '50% 28%'
const PHOTO_ALT = 'Portrait of a young woman in soft natural light'
const photo = (id: string, w: number) => `${import.meta.env.BASE_URL}img/rv/${id}-${w}.webp`

type Box = { x: number; y: number; w: number; h: number }
type Geo = { phone: boolean; H: number; slots: Box[]; textLeft: number; textH: number; navBelow: boolean }

function layout(W: number, phone: boolean): Geo {
  if (phone) {
    // hero on the left; the queue stacks on the right: next at the baseline, the one after above it
    const g = 10
    const hw = (W - 0.6 * g) / 1.5
    const hh = hw * 1.25
    const th = (hh - g) / 2
    const tw = W - g - hw
    return {
      phone, H: hh, textLeft: 0, textH: 0, navBelow: true,
      slots: [
        { x: 0, y: 0, w: hw, h: hh },
        { x: hw + g, y: th + g, w: tw, h: th },
        { x: hw + g, y: 0, w: tw, h: th },
      ],
    }
  }
  const H = Math.max(420, Math.min(600, W * 0.43))
  const hw = H * 0.8
  const th = H * 0.42
  const tw = th * 0.8
  const gap = Math.max(32, Math.min(72, W * 0.05))
  const g2 = Math.max(14, Math.min(24, W * 0.018))
  const x1 = hw + gap
  return {
    phone, H, textLeft: x1, textH: H - th - Math.max(28, H * 0.07),
    // the two buttons (2 × 132 + 10) sit beside the queue when there is room, else under the strip
    navBelow: W - (x1 + 2 * tw + g2) < 274 + 40,
    slots: [
      { x: 0, y: 0, w: hw, h: H },
      { x: x1, y: H - th, w: tw, h: th },
      { x: x1 + tw + g2, y: H - th, w: tw, h: th },
    ],
  }
}

// ── motion ──────────────────────────────────────────────────────────────────
// Every frame is drawn at the large frame's size and placed by transform (x, y, scale), so the
// portraits move on the compositor and one picture can travel from a small frame into the large one.
// One step runs at a time: a press during a step is held and runs as soon as it ends.
// "Clip & settle": the queue rises out of / sinks into the shared baseline behind a clip, and each
// picture settles from a slightly closer crop.
const MOVE = [0.6, 0, 0.2, 1] as const // slow out, slow in: no overshoot
const D = 0.75 // seconds, one step
const LOCK = 760 // ms: input is held, not dropped, until the step has landed
const FULL = 'inset(0% 0% 0% 0% )'
const SUNK = 'inset(100% 0% 0% 0% )' // folded down into the baseline
const ZOOM_Q = 1.08 // a small frame's crop sits a touch closer than the large one

type Role = 'move' | 'grow' | 'shrink' | 'stay' | 'leave' | 'sink' | 'rise' | 'under'
type Item = { k: number; key: string; role: Role; a: number; b: number; n: number }

export function ReviewsStrip() {
  const [tr, setTr] = useState({ from: 0, to: 0, n: 0 })
  const i = tr.to
  const gen = useRef<number[]>(RV6.map(() => 0))
  const busy = useRef(false)
  const pending = useRef<number | null>(null)
  const timer = useRef(0)
  const stage = useRef<HTMLDivElement>(null)
  const [geo, setGeo] = useState<Geo | null>(null)
  const [snap, setSnap] = useState(true) // a resize moves the frames at once, never animated
  const reduce = !!useReducedMotion()
  const down = useRef<{ x: number; y: number } | null>(null)

  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const mq = window.matchMedia('(max-width: 900px)') /* tablets take the stacked layout too */
    const run = () => { setSnap(true); setGeo(layout(el.clientWidth, mq.matches)) }
    run()
    const ro = new ResizeObserver(run)
    ro.observe(el)
    mq.addEventListener('change', run)
    return () => { ro.disconnect(); mq.removeEventListener('change', run) }
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])

  const slot = (k: number, at: number) => (k - at + N) % N
  const wrap = (n: number) => ((n % N) + N) % N

  const start = (from: number, to: number) => {
    if (to === from) { setTr((t) => ({ from: to, to, n: t.n })); busy.current = false; return }
    // a frame coming on stage mounts afresh, so it always starts from its own entrance pose
    RV6.forEach((_, k) => {
      const a = slot(k, from), b = slot(k, to)
      if (a > 2 && b < 3) gen.current[k]++
    })
    setSnap(false)
    setTr((t) => ({ from, to, n: t.n + 1 }))
    if (reduce) { busy.current = false; return }
    busy.current = true
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const p = pending.current
      pending.current = null
      if (p !== null && p !== to) start(to, p)
      else { busy.current = false; setTr((t) => ({ from: to, to, n: t.n })) }
    }, LOCK)
  }
  // `to` is relative to where the strip is heading, so Next twice in quick succession means two steps
  const go = (to: number | ((at: number) => number)) => {
    const base = busy.current && pending.current !== null ? pending.current : i
    const next = wrap(typeof to === 'function' ? to(base) : to)
    if (busy.current) { pending.current = next; return }
    if (next !== i) start(i, next)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go((at) => at + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go((at) => at - 1) }
  }
  const onDown = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') down.current = { x: e.clientX, y: e.clientY } }
  const onUp = (e: React.PointerEvent) => {
    const d = down.current
    down.current = null
    if (!d) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - d.y)) go((at) => at + (dx < 0 ? 1 : -1))
  }

  // what each portrait does in this step
  const items: Item[] = []
  RV6.forEach((_, k) => {
    const a = slot(k, tr.from), b = slot(k, tr.to)
    const n = gen.current[k]
    const it = (role: Role) => items.push({ k, key: `${k}-${n}`, role, a, b, n })
    if (a > 2 && b > 2) return
    if (a === b) return it('stay')
    if (a < 3 && b < 3) {
      if (b === 0) return it('grow')
      if (a === 0) return it('shrink')
      return it('move')
    }
    if (a < 3) return it(a === 0 ? 'leave' : 'sink')
    return it(b === 0 ? 'under' : 'rise')
  })

  const r = RV6[i]
  const still = reduce || snap

  return (
    <section id="reviews" className={'rss' + (geo?.navBelow && !geo.phone ? ' nav-below' : '')} aria-labelledby="rss-title" aria-roledescription="carousel" onKeyDown={onKey}>
      {/* no visible title: the section is named for screen readers only */}
      <h2 id="rss-title" className="sr-only">
        Reviews
      </h2>

      <div className="rss-body">
        <div
          ref={stage}
          className="rss-stage"
          style={geo ? { height: geo.H } : undefined}
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => (down.current = null)}
        >
          {geo && items.map((it) => <Frame key={it.key} it={it} geo={geo} still={still} hero={it.b === 0} />)}

          {/* the two small frames' buttons sit above the pictures and never move, so focus stays put */}
          {geo && [1, 2].map((s) => {
            const k = wrap(i + s)
            const b = geo.slots[s]
            return (
              <button
                key={s}
                type="button"
                className="rss-pick"
                data-s={s}
                style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
                onClick={() => go((at) => at + s)}
                aria-label={`Show review ${pad(k + 1)}, ${RV6[k].name}, ${RV6[k].concern.toLowerCase()} routine`}
              />
            )
          })}

          {geo && !geo.phone && (
            <div className="rss-text" style={{ left: geo.textLeft, height: geo.textH }}>
              <Words i={i} r={r} reduce={reduce} />
            </div>
          )}

          {geo && !geo.navBelow && (
            <div className="rss-nav">
              <Nav go={go} />
            </div>
          )}
        </div>

        <p className="rss-note">Sample reviews. Photos are illustrative.</p>

        {geo?.phone && (
          <div className="rss-text is-phone">
            <Words i={i} r={r} reduce={reduce} />
          </div>
        )}
        {geo?.navBelow && (
          <div className={'rss-nav ' + (geo.phone ? 'is-phone' : 'is-below')}>
            <Nav go={go} />
          </div>
        )}
      </div>
    </section>
  )
}

function Frame({ it, geo, still, hero }: { it: Item; geo: Geo; still: boolean; hero: boolean }) {
  const H0 = geo.slots[0]
  const at = (s: number) => {
    const b = geo.slots[Math.min(s, 2)]
    return { x: b.x, y: b.y, scaleX: b.w / H0.w, scaleY: b.h / H0.h }
  }
  const zoom = (s: number) => (s === 0 ? 1 : ZOOM_Q)
  const t = (o: object = {}): TargetAndTransition['transition'] => (still ? { duration: 0 } : { duration: D, ease: MOVE, ...o })
  const { role, a, b } = it
  const qd = (s: number) => 0.14 + 0.07 * (s - 1) // the queue follows a beat behind the large frame
  const id = PHOTOS[it.k % PHOTOS.length]

  // [outer from, outer to, picture zoom from, picture zoom to, z]
  let o0: TargetAndTransition = { ...at(a), clipPath: FULL, opacity: 1 }
  let o1: TargetAndTransition = { ...at(b), clipPath: FULL, opacity: 1, transition: t() }
  let z0 = zoom(a), z1 = zoom(b), zt = t()
  let zi = 2
  switch (role) {
    case 'grow': zi = 3; break
    case 'shrink': zi = 3; break
    case 'leave': // the old large portrait holds its place under the new one, easing a little closer
      zi = 1
      o1 = { ...at(0), clipPath: FULL, opacity: [1, 1, 0], transition: { ...t(), opacity: { duration: still ? 0 : D, times: [0, 0.9, 1] } } }
      z1 = 1.06
      break
    case 'under': // Previous: the new large portrait waits underneath and is uncovered as the old one shrinks away
      zi = 1
      o0 = { ...at(0), clipPath: FULL, opacity: 1 }
      o1 = { ...at(0), clipPath: FULL, opacity: 1, transition: t() }
      z0 = 1.1
      z1 = 1
      zt = t({ duration: 0.8, ease: EASE })
      break
    case 'sink': // a small frame leaving folds down into the baseline
      o0 = { ...at(a), clipPath: FULL, opacity: 1 }
      o1 = { ...at(a), clipPath: SUNK, opacity: 1, transition: t({ duration: 0.55 }) }
      z1 = 1.14
      zt = t({ duration: 0.55 })
      break
    case 'rise': // a small frame arriving rises out of the baseline, a beat after the large frame moves
      o0 = { ...at(b), clipPath: SUNK, opacity: 1 }
      o1 = { ...at(b), clipPath: FULL, opacity: 1, transition: t({ duration: 0.6, delay: still ? 0 : qd(b), ease: MOVE }) }
      z0 = 1.2
      zt = t({ duration: 0.7, delay: still ? 0 : qd(b), ease: EASE })
      break
  }
  return (
    <motion.div
      className={'rss-f' + (hero ? ' is-hero' : '')}
      data-s={hero ? 0 : b < 3 ? b : undefined}
      aria-hidden={hero ? undefined : true}
      initial={o0}
      animate={o1}
      style={{ width: H0.w, height: H0.h, zIndex: zi, originX: 0, originY: 0 }}
    >
      <motion.span className="rss-img" initial={{ scale: z0 }} animate={{ scale: z1, transition: zt }} style={{ ['--pos' as string]: PHOTO_POS, ['--z' as string]: 1 }}>
        <img
          src={photo(id, 1200)}
          srcSet={`${photo(id, 600)} 600w, ${photo(id, 1200)} 1200w`}
          sizes={geo.phone ? '(max-width: 760px) 64vw, 30vw' : '34vw'}
          alt={hero ? PHOTO_ALT : ''}
          draggable={false}
        />
      </motion.span>
      <span className="rss-veil" aria-hidden="true" />
    </motion.div>
  )
}

function Words({ i, r, reduce }: { i: number; r: (typeof RV6)[number]; reduce: boolean }) {
  // out: a quick fade; in: a short rise, name and routine together, the quote a breath behind
  const V: Variants = {
    hide: { opacity: 0, y: reduce ? 0 : 12 },
    show: (d: number) => ({ opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.5, ease: EASE, delay: reduce ? 0 : 0.32 + d } }),
    out: { opacity: 0, y: reduce ? 0 : -6, transition: { duration: reduce ? 0 : 0.24, ease: [0.4, 0, 1, 1] as const } },
  }
  return (
    <>
      <p className="rss-count" aria-hidden="true">
        <span>Reviews</span>
        <span className="rss-num">
          <span className="rss-roll">
            <AnimatePresence initial={false}>
              <motion.span
                key={i}
                initial={{ y: reduce ? 0 : '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: { duration: reduce ? 0 : 0.5, ease: EASE, delay: reduce ? 0 : 0.3 } }}
                exit={{ y: reduce ? 0 : '-100%', opacity: 0, transition: { duration: reduce ? 0 : 0.34, ease: MOVE } }}
              >
                {pad(i + 1)}
              </motion.span>
            </AnimatePresence>
          </span>{' '}
          <small>/ {pad(N)}</small>
        </span>
      </p>
      <div className="rss-live" aria-live="polite">
        {/* every review set invisibly in one cell: the box is always as tall as the longest,
            so nothing below it moves from one review to the next */}
        <div className="rss-sizer" aria-hidden="true">
          {RV6.map((x, n) => (
            <figure key={n} className="rss-fig">
              <figcaption><b>{x.name}</b><span>{x.concern} routine</span></figcaption>
              <blockquote><Quote q={x.quote} /></blockquote>
            </figure>
          ))}
        </div>
        {/* the old words leave while the new ones arrive in the same cell: no empty beat between them */}
        <AnimatePresence initial={false}>
          <motion.figure key={i} className="rss-fig" initial="hide" animate="show" exit="out">
            <motion.figcaption variants={V} custom={0}>
              <b>{r.name}</b>
              <span>{r.concern} routine</span>
            </motion.figcaption>
            <motion.blockquote variants={V} custom={0.06}>
              <Quote q={r.quote} />
            </motion.blockquote>
          </motion.figure>
        </AnimatePresence>
      </div>
    </>
  )
}

function Nav({ go }: { go: (n: (at: number) => number) => void }) {
  return (
    <>
      <button type="button" className="o-pill o-pill-line rss-btn" onClick={() => go((at) => at - 1)} aria-label="Previous review">
        <span aria-hidden="true">←</span> Previous
      </button>
      <button type="button" className="o-pill o-pill-line rss-btn" onClick={() => go((at) => at + 1)} aria-label="Next review">
        Next <span aria-hidden="true">→</span>
      </button>
    </>
  )
}
