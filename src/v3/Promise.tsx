import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { SCROLL_SPRING } from '../lib/motion'
import { LIQUID, Say } from './Sections3'

/* ── Our promise ─────────────────────────────────────────────
   A portrait inside a tilted oval, with four promise cards floating
   around it at different depths. Everything moves on transform and
   opacity only, so it stays on the compositor. */

const CARDS: { title: string; depth: number }[] = [
  { title: 'Our own line, start to finish', depth: 1 },
  { title: 'One job per step', depth: 1.7 },
  { title: 'Sent in the order you use it', depth: 1.3 },
  { title: 'Advice, not diagnosis', depth: 2 },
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
        <h3>{c.title}</h3>
      </motion.div>
    </motion.div>
  )
}

export function OurPromise() {
  const ref = useRef<HTMLElement>(null)
  const still = !!useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  // a soft spring between scroll and motion keeps it gliding instead of stepping with the wheel
  const p = useSpring(scrollYProgress, SCROLL_SPRING)
  const ovalRot = useTransform(p, [0, 1], still ? [-38, -38] : [-48, -30])
  const ovalScale = useTransform(p, [0, 0.45, 1], still ? [1, 1, 1] : [0.86, 1, 1.04])
  const photoRot = useTransform(ovalRot, (r) => -r)
  const photoY = useTransform(p, [0, 1], still ? ['0%', '0%'] : ['-4%', '4%'])
  const f1y = useTransform(p, [0, 1], still ? [0, 0] : [220, -260])
  const f1r = useTransform(p, [0, 1], still ? [24, 24] : [6, 40])
  const f2y = useTransform(p, [0, 1], still ? [0, 0] : [160, -200])
  const f2r = useTransform(p, [0, 1], still ? [-20, -20] : [-38, -6])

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
      <p className="o-fine op-label">From the counter</p>
      <Say id="op-title" className="op-q">
        “Not more products. The right four, in the right order.”
      </Say>
      <p className="o-fine op-who">Noor Haddad, licensed esthetician and co-founder (fictional)</p>

      <div className="op-stage" ref={stage}>
        <motion.div className="op-oval" style={{ rotate: ovalRot, scale: ovalScale }} aria-hidden>
          <motion.div className="op-photo" style={{ rotate: photoRot }}>
            <motion.div className="op-photo-in" style={{ y: photoY }}>
              <Img k="f/noor" sizes="(max-width: 900px) 60vw, 34vw" alt="" />
            </motion.div>
          </motion.div>
        </motion.div>

        <motion.div className="op-float op-float-1" style={{ y: f1y, rotate: f1r }} aria-hidden>
          <span className="op-bob">
            <PourBottle k="p/so-brightening" liquid={LIQUID['so-brightening']} tip={150} still={still} onDrip={drip} />
          </span>
        </motion.div>
        <motion.div className="op-float op-float-2" style={{ y: f2y, rotate: f2r }} aria-hidden>
          <span className="op-bob op-bob-2">
            <PourBottle k="p/so-hydrating" liquid={LIQUID['so-hydrating']} tip={-160} still={still} onDrip={drip} />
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
