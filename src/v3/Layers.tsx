import { useLayoutEffect, useRef, useState } from 'react'
import {
  motion,
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { STEPS, type Daypart, type StepId } from '../data/catalog'
import { Img } from '../lib/Img'
import './layers.css'

/* ── Prototype · "Layers" v7 (preview only, ?layers) ─────────────────────────────
   v6, with Night as its own sequence. The scroll holds two runs of plates: Morning 01 → 04, then
   Night 01 → 03. At the turning point the morning plates above 01 drop away (top first) and only
   01 Cleanse stays, now in Night's colours; Night's 02 and 03 then rise as the scroll goes on.
   Scrolling back up runs it in reverse: Night's 03 and 02 go, and at the turning point Morning's
   plates rise back onto 01, so the way back retraces the way down.
   Every change of sequence (scroll or button) is a short blend (0.75 s) from where the plates
   are to where the new sequence puts them, interruptible mid-way, so nothing ever jumps.
   v6 notes follow (its fractions are replaced below).

   v6: v5, with Morning → Night following the scroll.
   · The section is longer: the four morning plates are laid down over the same distance as before
     (to 64% of the way), the full morning stack then rests for a moment, and at 76% the section
     turns to Night: Protect is drawn off and the band, words and plates change, exactly as when the
     Night button is pressed. The last quarter is Night's own stretch, so it can be read.
   · Scrolling back up past the same point returns to Morning.
   · A band around the turning point (±2.2%, about 70px) where nothing changes, so hovering near
     it never flickers; each turn is a full Morning/Night switch, never a partial one.
   · The buttons still work: they set the time of day until the scroll next crosses the turning
     point, which then sets it again. Reduced motion: no automatic switching, buttons only.

   v5 notes follow. ─────────────────────────────
   v2 exactly (layout, motion, Morning / Night, phones), with the plate imagery art-directed:
   the same four product textures, framed as close-ups of each step's product (gel, serum drop,
   cream, sunscreen on skin) and graded to one warm ivory ground (CSS only, files unchanged).

   v2 notes follow. ──────────────────────────
   Same concept and composition as v1; the motion is rebuilt.

   Scroll
   · One continuous timeline: the section's scroll maps to a position 0 → 3, with a short
     still margin at each end only. No rest phases between plates.
   · Each plate travels over 1.65 units and the next starts 0.68 later, so something is always
     moving and one plate is still settling while the next begins to rise.
   · The rise starts at about the page's own speed (ease-out sine: entry slope 1.57 over
     a window wider than the travel) and slows into place; it never outruns the scroll.
   · Scroll is passed through an over-damped spring (no overshoot), so fast flicks, slow
     drags, touch and wheel all read the same and a change of direction simply reverses.
   · Plate positions never depend on the number of steps: Night (three steps) uses the same
     first three slots, so switching while pinned moves nothing.

   Morning / Night (about 0.7 s, in this order)
   · 0      the tray's chip slides across
   · 0      the band's colour starts to change (0.7 s)
   · 0.06   plates change colour and grade one after another, top of the stack first (40 ms apart)
   · 0      the line under the headline fades out (0.18 s), the new one fades in at 0.2 s
   · 0      the headline, step line and plate labels dip out (0.18 s), change colour while
            unseen, and return by 0.6 s, so they never sink into a mid-tone
   · Protect (morning only) is wiped off downwards for Night and laid back on for Morning;
     only its own inner layer animates, so the scroll transform is never interrupted. */

// k: texture · at: the focal point (object-position and zoom origin) · zoom: how close the frame
// sits · g: grade to the house ivory (about rgb 240 232 226, as the graded gel and arm already are)
type Pic = { k: string; at: string; zoom: number; g: string }
// v8: each step has its own Morning and Night photograph. The crop, framing and grade are baked
// into the files (one backdrop for Morning, the same hue a touch lower for Night), so the frame
// sits at the centre, unzoomed and ungraded here.
const pic = (k: string): Pic => ({ k, at: '50% 50%', zoom: 1, g: 'none' })
const TEX: Record<StepId, Pic> = {
  // a clear gel cleanser
  cleanse: pic('l8/am-cleanse'),
  // a watery serum from a clear dropper
  treat: pic('l8/am-treat'),
  // a translucent gel (the Gel Cream)
  hydrate: pic('l8/am-hydrate'),
  // SPF lotion on the forearm
  protect: pic('l8/am-protect'),
}
// Night: a cleansing balm, a facial oil, a rich cream (the Moisturising Cream); no Protect
const TEX_PM: Partial<Record<StepId, Pic>> = {
  cleanse: pic('l8/pm-cleanse'),
  treat: pic('l8/pm-treat'),
  hydrate: pic('l8/pm-hydrate'),
}
const DAY = {
  am: { name: 'Morning', word: 'start', body: 'Refresh, hydrate and prepare your skin for the day ahead, in a few light, gentle steps.' },
  pm: { name: 'Night', word: 'end', body: 'Calm and nourish your skin at the end of the day, and let it restore overnight.' },
} as const
const SLOTS = 4 // the section is always built for four plates
const inNight = (id: StepId) => id !== 'protect'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeOutSine = (t: number) => Math.sin((t * Math.PI) / 2)
const smooth = (t: number) => t * t * (3 - 2 * t)

/** scroll progress (0–1) → timeline position (0 → SLOTS-1), still for the first 4% and last 8% */
// the section's scroll, in parts (fractions of the scrolled distance): a short still start, the
// morning plates laid down, the morning stack at rest, then Night (see layers.css for the heights)
// In svh of scroll (desktop; phones 0.9×): 10 still · 168 morning plates (56 per step) · 20 the
// morning stack at rest · turn · 16 Night's 01 alone · 130 Night's 02 and 03 (56 per step) · 14 at rest
// = 358 (v6: 336). As fractions:
const P0 = 0.028 // morning plates begin
const P1 = 0.497 // morning's fourth plate has arrived
const TURN = 0.553 // Morning ↔ Night
const BAND = 0.02 // no change within ±BAND of TURN (about 7svh, 65px)
const N0 = 0.598 // Night's 02 begins
const N1 = 0.961 // Night's 03 has arrived
// three arrivals share the timeline: each travels over WIN and starts STEP after the last, so the
// next plate begins to rise while the one before is still settling (overlap WIN - STEP)
const WIN = 1.65
const STEP = (SLOTS - 1 - WIN) / (SLOTS - 2)
/** how far plate i has arrived (0 below the screen → 1 resting) at timeline position x */
const arrive = (x: number, i: number) => (i === 0 ? 1 : easeOutSine(clamp01((x - (i - 1) * STEP) / WIN)))

/* A sequence: which plates (part) laid down over which stretch of the scroll (side). Normally
   part = side; a button press can show the other part over the current stretch. */
type Seq = { part: Daypart; side: Daypart }
/** a sequence, or a blend between two (a change caught mid-way is itself blended from) */
type Mix = Seq | { a: Mix; b: Mix; m: number }
const LEN = { am: SLOTS - 1, pm: STEP + WIN } // timeline length of each run: 3 arrivals / 2 arrivals
const seqE = (q: Seq, p: number, i: number) => {
  if (q.part === 'pm' && i === SLOTS - 1) return 0 // Protect: not part of Night
  const f = q.side === 'am' ? clamp01((p - P0) / (P1 - P0)) : clamp01((p - N0) / (N1 - N0))
  return arrive(f * LEN[q.part], i)
}
// plates leaving go top first; plates returning come back bottom first, as a stack is laid
const stag = (m: number, k: number) => clamp01((m - 0.12 * k) / (1 - 0.12 * (SLOTS - 2)))
const mixE = (q: Mix, p: number, i: number): number => {
  if (!('m' in q)) return seqE(q, p, i)
  const a = mixE(q.a, p, i)
  const b = mixE(q.b, p, i)
  const k = b > a ? i - 1 : SLOTS - 1 - i
  return a + (b - a) * smooth(stag(q.m, Math.max(0, k)))
}

type Geo = { t: number; card: number; enter: number; phone: boolean }

export function Layers() {
  const [part, setPart] = useState<Daypart>('am')
  // after the first switch, words dip out and back in around the colour change (see layers.css),
  // so they never pass through a low-contrast mid-tone against the changing band
  const [dips, setDips] = useState(0)
  const partNow = useRef<Daypart>('am')
  // the headline's one changing word (start / end) turns at the dip's low point, when the words are out
  const [titlePart, setTitlePart] = useState<Daypart>('am')
  const titleTimer = useRef(0)
  const choose = (x: Daypart) => {
    if (x === partNow.current) return
    partNow.current = x
    setPart(x)
    setDips((n) => n + 1)
    clearTimeout(titleTimer.current)
    if (reduce) setTitlePart(x)
    else titleTimer.current = window.setTimeout(() => setTitlePart(partNow.current), 210)
  }
  const reduce = !!useReducedMotion()
  const sec = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [geo, setGeo] = useState<Geo | null>(null)
  const { scrollYProgress } = useScroll({ target: sec, offset: ['start start', 'end end'] })
  // over-damped: settles in ~0.25 s, never overshoots, so reversing never bounces
  const eased = useSpring(scrollYProgress, { stiffness: 260, damping: 46, mass: 0.6, restDelta: 0.0001 })
  // which side of the turning point the scroll is on; the time of day changes only when it crosses
  const side = useRef<Daypart>('am')
  // the sequence shown, the one it is blending from, and how far the blend has gone
  const seq = useRef<Seq>({ part: 'am', side: 'am' })
  const from = useRef<Mix>(seq.current)
  const blend = useMotionValue(1)
  const plateE = useRef((p: number, m: number, i: number) => mixE({ a: from.current, b: seq.current, m }, p, i)).current
  const toSeq = (next: Seq) => {
    if (next.part === seq.current.part && next.side === seq.current.side) return
    const m = blend.get()
    from.current = m < 0.999 ? { a: from.current, b: seq.current, m } : seq.current
    seq.current = next
    blend.jump(0)
    animate(blend, 1, { duration: reduce ? 0 : 0.75, ease: 'linear' })
  }
  const pick = (x: Daypart) => {
    toSeq({ part: x, side: side.current })
    choose(x)
  }
  useMotionValueEvent(eased, 'change', (p) => {
    if (reduce) return
    const s: Daypart = p > TURN + BAND ? 'pm' : p < TURN - BAND ? 'am' : side.current
    if (s === side.current) return
    side.current = s
    toSeq({ part: s, side: s })
    choose(s)
  })

  // the step line follows the sequence being shown (so Night opens on 01)
  const [top, setTop] = useState(0)
  const findTop = () => {
    const p = eased.get()
    let k = 0
    for (let i = 0; i < SLOTS; i++) if (seqE(seq.current, p, i) > 0.6) k = i
    if (k !== top) setTop(k)
  }
  useMotionValueEvent(eased, 'change', findTop)
  useMotionValueEvent(blend, 'change', findTop)
  const topNow = Math.min(top, part === 'pm' ? SLOTS - 2 : SLOTS - 1)

  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      const phone = innerWidth <= 900
      const t = phone ? 46 : 58
      const card = Math.min(r.height - 3 * t, r.width * (phone ? 1.05 : 0.8) + t)
      const stick = el.closest('.ly-stick')!.getBoundingClientRect()
      // it starts a quarter of a plate below the screen, so the quickest part of the rise is unseen
      setGeo({ t, card, enter: stick.bottom - r.top + card * 0.25, phone })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const parts: Daypart[] = ['am', 'pm']
  return (
    <section
      ref={sec}
      className={'ry ly ly2 ly6 ly7 ry-is-' + part + (reduce ? ' ly-still' : '') + (dips ? (dips % 2 ? ' ly-dip-a' : ' ly-dip-b') : '')}
      id="routine"
      aria-labelledby="ry-title"
      style={{ '--ly-n': SLOTS } as React.CSSProperties}
    >
      <div className="ly-stick">
        <div className="ly-in">
          <div className="ly-copy">
            <h2 id="ry-title" className="ry-title">
              A softer {DAY[titlePart].word} <br className="ry-br" />
              to your day.
            </h2>
            <div className="ry-switch ly-switch" role="tablist" aria-label="Time of day">
              {parts.map((x) => (
                <button key={x} role="tab" aria-selected={part === x} className="ry-sw" onClick={() => pick(x)}>
                  {part === x && (
                    <motion.span
                      layoutId="ly-chip"
                      className="ly-chip"
                      transition={reduce ? { duration: 0 } : { duration: 0.36, ease: [0.32, 0.72, 0, 1] }}
                    />
                  )}
                  <span className="ly-sw-t">{DAY[x].name}</span>
                </button>
              ))}
            </div>
            <p className="ly-body ly-x">
              {parts.map((x) => (
                <span key={x} className={x === part ? 'is-on' : ''} aria-hidden={x !== part}>
                  {DAY[x].body}
                </span>
              ))}
            </p>
            <div className="ly-now" aria-live="polite">
              {STEPS.map((s, i) => (
                <p key={s.id} className={'ly-line' + (i === topNow ? ' is-on' : '')}>
                  <span className="ly-k">{String(i + 1).padStart(2, '0')}</span>
                  {s.line}
                </p>
              ))}
            </div>
          </div>
          <div className="ly-stage" ref={stage}>
            {geo &&
              STEPS.map((s, i) => (
                <Plate
                  key={s.id}
                  i={i}
                  geo={geo}
                  eased={eased}
                  blend={blend}
                  plateE={plateE}
                  still={reduce}
                  shown={part === 'am' || inNight(s.id)}
                  no={String(i + 1).padStart(2, '0')}
                  name={s.name}
                  img={TEX[s.id]}
                  imgPm={TEX_PM[s.id]}
                />
              ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Plate(props: {
  i: number
  geo: Geo
  eased: MotionValue<number>
  blend: MotionValue<number>
  plateE: (p: number, m: number, i: number) => number
  still: boolean
  shown: boolean
  no: string
  name: string
  img: Pic
  imgPm?: Pic
}) {
  const { i, geo, eased, blend, plateE, still, shown } = props
  const rest = i * geo.t
  const src = [eased, blend] as MotionValue<number>[]
  const e = useTransform(src, ([p, m]: number[]) => (still ? 1 : plateE(p, m, i)))
  // how many plates lie on this one (continuous); plates that have left (Protect at night) add nothing
  const over = useTransform(src, ([p, m]: number[]) => {
    if (still) return 0
    let d = 0
    for (let j = i + 1; j < SLOTS; j++) d += plateE(p, m, j)
    return d
  })
  const y = useTransform(e, (v) => geo.enter + (rest - geo.enter) * v)
  // lifted: a touch larger; covered: steps back from its top edge, eased so the hand-over is soft
  const scale = useTransform([e, over] as MotionValue<number>[], ([a, d]: number[]) => (1 + 0.03 * (1 - a)) * (1 - 0.02 * smooth(Math.min(d, 1)) - 0.012 * Math.max(0, d - 1)))
  const lift = useTransform(e, (v) => (v <= 0 ? 0 : 1 - smooth(v)))
  const sit = useTransform(e, (v) => smooth(v))
  const veil = useTransform(over, (d) => 0.2 * smooth(Math.min(d, 1)) + 0.05 * Math.max(0, d - 1))
  const zoom = useTransform(e, (v) => 1.08 - 0.08 * v)
  const drift = useTransform(e, (v) => (1 - v) * -5 + '%')
  // Morning/Night: colour and grade change top of the stack first, 40 ms apart
  const delay = { transitionDelay: `${0.06 + i * 0.04}s` }

  return (
    <motion.article
      className="ly-plate"
      style={{ height: geo.card, y: still ? 0 : y, scale: still ? 1 : scale, zIndex: i + 1 }}
      aria-hidden={!shown}
      aria-label={`${props.no} ${props.name}`}
    >
      {/* Protect leaves for Night and returns for Morning on this inner layer only */}
      <motion.div
        className="ly-hold"
        initial={false}
        // a wipe, not a fade: the plate is drawn off downwards (and laid back on, upwards),
        // so the plate beneath never shows through it
        // v7: Protect now leaves by dropping away with the plates above Cleanse, so the wipe stays open
        animate={shown || !still ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 } : { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0 }}
        transition={
          still
            ? { duration: 0 }
            : shown
              ? { duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] } // laid on: slows into place
              : { duration: 0.38, ease: [0.55, 0, 0.8, 0.15] } // drawn off: speeds away, no lingering sliver
        }
      >
        <motion.span className="ly-sh ly-sh-lift" style={{ opacity: lift }} aria-hidden />
        <motion.span className="ly-sh ly-sh-sit" style={{ opacity: sit }} aria-hidden />
        <div className="ly-face" style={delay}>
          <header className="ly-head" style={{ height: geo.t, ...delay }}>
            <span className="ly-no" style={delay}>{props.no}</span>
            <span className="ly-name" style={delay}>{props.name}</span>
          </header>
          <div className="ly-img">
            <motion.div className="ly-imgin" style={{ scale: still ? 1 : zoom, y: still ? 0 : drift }}>
              {[props.img, props.imgPm].map(
                (im, n) =>
                  im && (
                    <Img
                      key={im.k}
                      k={im.k}
                      // v8: the Night photograph lies over the Morning one and fades in with the
                      // Morning/Night change, on the same stagger as the grade change it replaces
                      className={n ? 'ly-pm-img' : undefined}
                      sizes={`${Math.round((geo.phone ? 100 : 46) * im.zoom)}vw`}
                      alt=""
                      style={
                        {
                          ...delay,
                          objectPosition: im.at,
                          transformOrigin: im.at,
                          // the framing (not motion): the scale property, so reduced motion keeps it too
                          scale: String(im.zoom),
                          '--ly-g': im.g,
                        } as React.CSSProperties
                      }
                    />
                  ),
              )}
            </motion.div>
          </div>
          <motion.span className="ly-veil" style={{ opacity: veil, ...delay }} aria-hidden />
        </div>
      </motion.div>
    </motion.article>
  )
}
