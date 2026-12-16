import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'motion/react'
import { PRODUCTS, brandById, money, stepById, type Product, type StepId } from '../data/catalog'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'
import { Goo } from './Goo'

/* ── What's inside: the eight products, one at a time ─────────
   Laid out like the reference's "circle" spread: a thin ring at the centre with
   the product rising out of its texture, four notes on leader lines round it,
   a dot index at the left edge, the product name and actions in the bottom
   corners. The ring is the auto-advance timer. All copy comes from the catalogue
   (brand wording only, no invented claims). */

const CYCLE = 6 // seconds per product
const TEXTURE: Record<Product['texture'], string> = {
  gel: 's/tex-gel',
  serum: 's/tex-serum',
  liquid: 's/tex-serum',
  cream: 's/tex-cream',
  lotion: 's/tex-lotion',
}
const TEXTURE_NAME: Record<Product['texture'], string> = { gel: 'Gel', serum: 'Serum', liquid: 'Liquid', cream: 'Cream', lotion: 'Lotion' }
/* the one touch of colour: a faint bloom behind the ring, in the step's hue */
const GLOW: Record<StepId, string> = { cleanse: '#d9f1e5', treat: '#e8dffb', hydrate: '#dce8fa', protect: '#fbe3d2' }

const FACTS = [
  { n: 5, k: 'brands we trust', line: "KraveBeauty, Paula's Choice, BYOMA, Dr.Jart+ and Supergoop!" },
  { n: 8, k: 'products, no doubles', line: 'Original packaging and the brands’ own prices.' },
  { n: 4, k: 'steps, thin to thick', line: 'Cleanse, treat, hydrate, protect. Packed in the order you use them.' },
]

const ArrowUR = () => (
  <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden>
    <path d="M4 10 10 4M5 4h5v5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/* counts up once when it scrolls into view */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.8 })
  const reduce = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || !seen) return
    if (reduce) {
      el.textContent = String(to).padStart(2, '0')
      return
    }
    const c = animate(0, to, { duration: 1.4, ease: EASE, onUpdate: (v) => (el.textContent = String(Math.round(v)).padStart(2, '0')) })
    return () => c.stop()
  }, [seen, to, reduce])
  return <span ref={ref}>00</span>
}

/* a value that slides out and the next one in when the product changes */
function Swap({ k, d, children }: { k: string; d: number; children: React.ReactNode }) {
  return (
    <span className="qy-swap">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={k}
          className="qy-swap-in"
          initial={{ opacity: 0, y: '0.6em' }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.7, delay: 0.1 + d * 0.07, ease: EASE } }}
          exit={{ opacity: 0, y: '-0.4em', transition: { duration: 0.28, ease: EASE } }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export function Quality() {
  const { addProduct } = useStore()
  const reduce = useReducedMotion()
  const sec = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const inView = useInView(stageRef, { amount: 0.4 })
  const seen = useInView(stageRef, { once: true, amount: 0.3 })
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  const [added, setAdded] = useState<string | null>(null)
  const p = PRODUCTS[i]
  const brand = brandById(p.brand)
  const step = stepById(p.step)
  const running = inView && !hold && !reduce

  const go = (n: number) => setI((n + PRODUCTS.length) % PRODUCTS.length)
  const add = () => {
    addProduct(p.id)
    setAdded(p.id)
  }
  useEffect(() => {
    if (!added) return
    const t = setTimeout(() => setAdded(null), 1800)
    return () => clearTimeout(t)
  }, [added])

  const rise = (d: number) => ({
    initial: { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.8, delay: d, ease: EASE },
  })

  const NOTES = [
    { pos: 'tl', k: 'What it does', v: `“${p.quote}”` },
    { pos: 'tr', k: 'Best for', v: p.forLine },
    { pos: 'bl', k: 'Texture · Size', v: `${TEXTURE_NAME[p.texture]} · ${p.size}` },
    { pos: 'br', k: `Step 0${step.n}`, v: `${step.name}. ${step.line}` },
  ]

  return (
    <section ref={sec} className="qy" id="about" aria-labelledby="qy-title">
      <div className="qy-in">
        <header className="qy-head">
          <motion.p className="qy-label" {...rise(0)}>
            What’s inside
          </motion.p>
          <motion.h2 id="qy-title" className="qy-title" {...rise(0.06)}>
            Eight products, each with one clear job.
          </motion.h2>
          <motion.p className="qy-sub" {...rise(0.12)}>
            Full-size, in their original packaging, at the brands’ own prices. Here is what each one does.
          </motion.p>
        </header>

        <div
          ref={stageRef}
          className={'qy-body' + (seen ? ' is-seen' : '')}
          onMouseEnter={() => setHold(true)}
          onMouseLeave={() => setHold(false)}
          onFocus={() => setHold(true)}
          onBlur={() => setHold(false)}
        >
          {/* faint colour bloom behind the ring */}
          <AnimatePresence initial={false}>
            <motion.span
              key={p.step}
              className="qy-glow"
              style={{ background: `radial-gradient(closest-side, ${GLOW[p.step]}, rgba(255,255,255,0))` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 1.2, ease: EASE } }}
              exit={{ opacity: 0, transition: { duration: 1.2, ease: EASE } }}
              aria-hidden
            />
          </AnimatePresence>

          {/* the circle: texture disc, timer ring, product */}
          <div className="qy-stage" aria-hidden>
            <div className="qy-disc">
              <AnimatePresence initial={false}>
                <motion.div
                  key={p.id}
                  className="qy-tex"
                  initial={{ opacity: 0, scale: 1.12 }}
                  animate={{ opacity: 1, scale: 1, transition: { duration: 1.4, ease: EASE } }}
                  exit={{ opacity: 0, transition: { duration: 0.8, ease: EASE } }}
                >
                  <Img k={TEXTURE[p.texture]} sizes="(max-width: 800px) 80vw, 480px" alt="" />
                </motion.div>
              </AnimatePresence>
            </div>
            <svg className="qy-ring" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="49.7" className="qy-ring-bg" />
              <circle
                key={i}
                cx="50"
                cy="50"
                r="49.7"
                pathLength={1}
                className="qy-ring-fill"
                style={{ animationDuration: CYCLE + 's', animationPlayState: running ? 'running' : 'paused' }}
                onAnimationEnd={() => go(i + 1)}
              />
            </svg>
            <Goo texture={p.texture} pulse={i} />
            <span className="qy-shadow" />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={p.id}
                className="qy-prod"
                initial={{ opacity: 0, y: 70, rotate: -7, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, rotate: 0, scale: 1, transition: { duration: 1.15, ease: EASE } }}
                exit={{ opacity: 0, y: -36, rotate: 5, scale: 0.97, transition: { duration: 0.45, ease: [0.4, 0, 1, 1] } }}
              >
                <div className="qy-bob">
                  <Img k={p.img} sizes="(max-width: 800px) 40vw, 260px" alt="" />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* four notes on leader lines */}
          {NOTES.map((n, d) => (
            <div key={n.pos} className={`qy-note qy-${n.pos}`}>
              <span className="qy-lead" aria-hidden />
              <span className="qy-dot" aria-hidden />
              <p className="qy-note-k">{n.k}</p>
              <p className={'qy-note-v' + (d === 0 ? ' is-quote' : '')}>
                <Swap k={p.id} d={d}>
                  {n.v}
                </Swap>
              </p>
            </div>
          ))}

          {/* dot index, left edge */}
          <nav className="qy-nav" aria-label="The eight products">
            <ol>
              {PRODUCTS.map((x, n) => (
                <li key={x.id}>
                  <button className={n === i ? 'is-on' : ''} onClick={() => go(n)} aria-current={n === i ? 'true' : undefined} aria-label={`${brandById(x.brand).name} ${x.short}`}>
                    <span className="qy-nav-d" aria-hidden />
                    <span className="qy-nav-t" aria-hidden>
                      {x.short}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <p className="qy-idx" aria-hidden>
            <b>{String(i + 1).padStart(2, '0')}</b> / 0{PRODUCTS.length}
          </p>

          {/* bottom corners: the product, and what to do with it */}
          <div className="qy-name" aria-live="polite">
            <p className="qy-brand">
              <Swap k={p.id} d={0}>
                {brand.name}
              </Swap>
            </p>
            <p className="qy-prod-n">
              <Swap k={p.id} d={1}>
                {p.name}
              </Swap>
            </p>
          </div>
          <div className="qy-cta">
            <p className="qy-price">
              <Swap k={p.id} d={2}>
                {money(p.price)}
              </Swap>
            </p>
            <button className="qy-add" onClick={add}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={added === p.id ? 'ok' : 'add'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  {added === p.id ? 'Added to bag' : 'Add to bag'}
                </motion.span>
              </AnimatePresence>
            </button>
            <a className="qy-link" href={p.url} target="_blank" rel="noreferrer">
              On {brand.name} <ArrowUR />
            </a>
          </div>
        </div>

        {/* the old story, kept as three quiet facts */}
        <ul className="qy-facts">
          {FACTS.map((f, n) => (
            <motion.li key={f.k} {...rise(n * 0.1)} viewport={{ once: true, amount: 0.6 }}>
              <span className="qy-fact-n">
                <Count to={f.n} />
              </span>
              <span className="qy-fact-k">{f.k}</span>
              <span className="qy-fact-l">{f.line}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  )
}
