import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { LIQUID, Label, Say } from './Sections3'

/* ── Our promise ─────────────────────────────────────────────
   A portrait inside a tilted oval, with four promise cards floating
   around it at different depths. Everything moves on transform and
   opacity only, so it stays on the compositor. */

const ic = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const ICONS = {
  price: (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden {...ic}>
      <path d="M18.5 5.5h9v9L15 27a2.1 2.1 0 0 1-3 0l-6-6a2.1 2.1 0 0 1 0-3L18.5 5.5Z" />
      <circle cx="23" cy="10" r="1.6" />
    </svg>
  ),
  single: (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden {...ic}>
      <path d="M17 4.5c4.5 5.7 8.3 10.6 8.3 15.3a8.3 8.3 0 0 1-16.6 0c0-4.7 3.8-9.6 8.3-15.3Z" />
      <path d="m13.2 19.6 2.7 2.7 5-5.2" />
    </svg>
  ),
  order: (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden {...ic}>
      <circle cx="8" cy="9" r="2.4" />
      <circle cx="8" cy="17" r="2.4" />
      <circle cx="8" cy="25" r="2.4" />
      <path d="M14 9h13M14 17h10M14 25h7" />
    </svg>
  ),
  advice: (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden {...ic}>
      <path d="M6 8.5A3.5 3.5 0 0 1 9.5 5h15A3.5 3.5 0 0 1 28 8.5v10a3.5 3.5 0 0 1-3.5 3.5H15l-6 5v-5H9.5A3.5 3.5 0 0 1 6 18.5v-10Z" />
      <path d="M12 12.5h10M12 16h6" />
    </svg>
  ),
}

const CARDS: { icon: keyof typeof ICONS; title: string; text: string; depth: number }[] = [
  { icon: 'price', title: "The brands' own prices", text: 'Every product is listed at its brand’s US price, checked on 15 December 2026. Nothing marked up.', depth: 1 },
  { icon: 'single', title: 'One job per step', text: 'No two products in your routine do the same thing. Nothing doubled up, nothing extra.', depth: 1.7 },
  { icon: 'order', title: 'Sent in the order you use it', text: 'Numbered in the box and on the card inside, so you always know what comes next.', depth: 1.3 },
  { icon: 'advice', title: 'Advice, not diagnosis', text: 'The Skin Consult follows the brands’ own guidance. For anything that persists, see a dermatologist.', depth: 2 },
]

function Card({ c, i, p, still }: { c: (typeof CARDS)[number]; i: number; p: MotionValue<number>; still: boolean }) {
  const y = useTransform(p, [0, 1], still ? [0, 0] : [70 * c.depth, -70 * c.depth])
  return (
    <motion.div className={`op-card op-card-${i + 1}`} style={{ y }}>
      <motion.div
        className="op-card-in"
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1, delay: i * 0.08, ease: EASE }}
      >
        <span className="op-icon">{ICONS[c.icon]}</span>
        <h3>{c.title}</h3>
        <p>{c.text}</p>
      </motion.div>
    </motion.div>
  )
}

export function OurPromise() {
  const ref = useRef<HTMLElement>(null)
  const still = !!useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  // a soft spring between scroll and motion keeps it gliding instead of stepping with the wheel
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  const ovalRot = useTransform(p, [0, 1], still ? [-38, -38] : [-48, -30])
  const ovalScale = useTransform(p, [0, 0.45, 1], still ? [1, 1, 1] : [0.86, 1, 1.04])
  const photoRot = useTransform(ovalRot, (r) => -r)
  const photoY = useTransform(p, [0, 1], still ? ['0%', '0%'] : ['-4%', '4%'])
  const f1y = useTransform(p, [0, 1], still ? [0, 0] : [220, -260])
  const f1r = useTransform(p, [0, 1], still ? [24, 24] : [6, 40])
  const f2y = useTransform(p, [0, 1], still ? [0, 0] : [160, -200])
  const f2r = useTransform(p, [0, 1], still ? [-20, -20] : [-38, -6])
  const line = useTransform(p, [0.1, 0.55], [0, 1])

  // drops poured from a held bottle, in stage coordinates
  const stage = useRef<HTMLDivElement>(null)
  const [drops, setDrops] = useState<{ id: number; x: number; y: number; fall: number; c: string }[]>([])
  const seq = useRef(0)
  const drip = (from: Element, c: string) => {
    const s = stage.current?.getBoundingClientRect()
    if (!s) return
    const b = from.getBoundingClientRect()
    setDrops((d) => [...d.slice(-14), { id: ++seq.current, x: b.left - s.left, y: b.top - s.top, fall: 170 + Math.random() * 80, c }])
  }

  return (
    <section ref={ref} className="o-sec op" id="counter" aria-labelledby="op-title">
      <Label>From the counter</Label>
      <Say id="op-title" className="op-q">
        “Most of my clients didn't need more products. They needed the right four, in the right order, and it didn't matter that they came from four
        different brands. That's how we built this shop.”
      </Say>
      <p className="o-fine op-who">Noor Haddad · Licensed esthetician and Skinorder co-founder (fictional)</p>

      <div className="op-stage" ref={stage}>
        <motion.div className="op-oval" style={{ rotate: ovalRot, scale: ovalScale }} aria-hidden>
          <motion.div className="op-photo" style={{ rotate: photoRot }}>
            <motion.div className="op-photo-in" style={{ y: photoY }}>
              <Img k="f/noor" sizes="(max-width: 900px) 60vw, 34vw" alt="" />
            </motion.div>
          </motion.div>
        </motion.div>

        <svg className="op-line" viewBox="0 0 400 600" aria-hidden>
          <motion.path d="M372 -10 C 340 120, 250 170, 262 300 S 380 470, 330 610" style={{ pathLength: line }} />
        </svg>

        <motion.div className="op-float op-float-1" style={{ y: f1y, rotate: f1r }} aria-hidden>
          <span className="op-bob">
            <PourBottle k="p/pc-c15" liquid={LIQUID['pc-c15']} tip={150} still={still} onDrip={drip} />
          </span>
        </motion.div>
        <motion.div className="op-float op-float-2" style={{ y: f2y, rotate: f2r }} aria-hidden>
          <span className="op-bob op-bob-2">
            <PourBottle k="p/byoma-serum" liquid={LIQUID['byoma-serum']} tip={-160} still={still} onDrip={drip} />
          </span>
        </motion.div>

        {drops.map((d) => (
          <span key={d.id} className="op-drop-at" style={{ left: d.x, top: d.y, ['--liq' as string]: d.c }}>
            <motion.i
              className="op-drop"
              initial={{ y: 0, scaleX: 0.3, scaleY: 0.3, opacity: 1 }}
              animate={{ y: [0, 0, d.fall, d.fall], scaleX: [0.3, 1, 0.85, 2.6], scaleY: [0.3, 1, 1.3, 0.15], opacity: [1, 1, 1, 0] }}
              transition={{ duration: 0.25 + d.fall / 420, times: [0, 0.2, 0.9, 1], ease: ['easeOut', 'easeIn', 'easeOut'] }}
              onAnimationComplete={() => setDrops((all) => all.filter((x) => x.id !== d.id))}
            />
            <motion.i
              className="op-ring"
              style={{ top: d.fall }}
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: [0, 0.9, 0], scale: [0.2, 1.3, 2.4] }}
              transition={{ delay: (0.25 + d.fall / 420) * 0.9, duration: 0.9, ease: EASE }}
            />
          </span>
        ))}

        <div className="op-cards">
          {CARDS.map((c, i) => (
            <Card key={c.title} c={c} i={i} p={p} still={still} />
          ))}
        </div>
      </div>
    </section>
  )
}

/** A floating bottle you can press and hold: it tips nozzle-down and drips until you let go. */
function PourBottle({ k, liquid, tip, still, onDrip }: { k: string; liquid: string; tip: number; still: boolean; onDrip: (nozzle: Element, c: string) => void }) {
  const [on, setOn] = useState(false)
  const hold = useRef(0)
  const nozzle = useRef<HTMLElement>(null)
  const stop = () => {
    window.clearTimeout(hold.current)
    setOn(false)
  }
  useEffect(() => () => window.clearTimeout(hold.current), [])
  useEffect(() => {
    if (!on) return
    let iv = 0
    const go = () => nozzle.current && onDrip(nozzle.current, liquid)
    const first = window.setTimeout(() => {
      go()
      iv = window.setInterval(go, 280)
    }, 650)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(iv)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on])
  if (still) return <Img k={k} sizes="120px" alt="" />
  return (
    <span
      className={'op-pour' + (on ? ' is-pour' : '')}
      style={{ ['--tip' as string]: `${tip}deg` }}
      onPointerDown={(e) => {
        if (e.button > 0) return
        e.currentTarget.setPointerCapture?.(e.pointerId)
        window.clearTimeout(hold.current)
        hold.current = window.setTimeout(() => setOn(true), 200)
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="op-tip">
        <Img k={k} sizes="120px" alt="" />
        <i className="op-nozzle" ref={nozzle} />
      </span>
      <span className="op-try">Hold to pour</span>
    </span>
  )
}
