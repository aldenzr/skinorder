import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'motion/react'
import { PRODUCTS, brandById, money, stepById, type Product } from '../data/catalog'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'
import { TINT } from './Sections3'

/* ── What's inside: the eight products, one at a time ─────────
   A product spotlight instead of a "why us" story. Each product sits on its own
   texture, inside a thin ring that doubles as the auto-advance timer; beside it,
   the brand's own one-line benefit and the real specs. All copy comes from the
   catalogue (brand wording only, no invented claims). */

const CYCLE = 6 // seconds per product
const TEXTURE: Record<Product['texture'], string> = {
  gel: 's/tex-gel',
  serum: 's/tex-serum',
  liquid: 's/tex-serum',
  cream: 's/tex-cream',
  lotion: 's/tex-lotion',
}
const TEXTURE_NAME: Record<Product['texture'], string> = { gel: 'Gel', serum: 'Serum', liquid: 'Liquid', cream: 'Cream', lotion: 'Lotion' }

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

export function Quality() {
  const { addProduct } = useStore()
  const reduce = useReducedMotion()
  const sec = useRef<HTMLElement>(null)
  const inView = useInView(sec, { amount: 0.35 })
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

  const line = (d: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.7, delay: 0.12 + d * 0.06, ease: EASE } },
    exit: { opacity: 0, y: -8, transition: { duration: 0.25, ease: EASE } },
  })

  return (
    <section ref={sec} className="qy" id="about" aria-labelledby="qy-title">
      <div className="qy-in">
        <header className="qy-head">
          <motion.p className="qy-label" initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease: EASE }}>
            What’s inside
          </motion.p>
          <motion.h2
            id="qy-title"
            className="qy-title"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.06, ease: EASE }}
          >
            Eight products, each with one clear job.
          </motion.h2>
          <motion.p className="qy-sub" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.12, ease: EASE }}>
            Full-size, in their original packaging, at the brands’ own prices. Here is what each one does.
          </motion.p>
        </header>

        <div className="qy-body" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
          {/* the index: eight rows, the active one carries the timer line */}
          <ol className="qy-list" aria-label="The eight products">
            {PRODUCTS.map((x, n) => (
              <li key={x.id}>
                <button className={'qy-item' + (n === i ? ' is-on' : '')} onClick={() => go(n)} aria-current={n === i ? 'true' : undefined}>
                  <span className="qy-item-thumb" style={{ background: TINT[x.step] }} aria-hidden>
                    <Img k={x.img} sizes="48px" alt="" />
                  </span>
                  <span className="qy-item-t">
                    <span className="qy-item-b">{brandById(x.brand).name}</span>
                    <span className="qy-item-n">{x.short}</span>
                  </span>
                  {n === i && (
                    <motion.span className="qy-item-bar" layoutId="qy-bar" transition={{ duration: 0.5, ease: EASE }} aria-hidden>
                      <span
                        key={i}
                        className="qy-item-fill"
                        style={{ animationDuration: CYCLE + 's', animationPlayState: running ? 'running' : 'paused' }}
                        onAnimationEnd={() => go(i + 1)}
                      />
                    </motion.span>
                  )}
                </button>
              </li>
            ))}
          </ol>

          {/* the stage: texture disc, ring, and the product rising out of it */}
          <div className="qy-stage" aria-hidden>
            <div className="qy-disc">
              <AnimatePresence initial={false}>
                <motion.div
                  key={TEXTURE[p.texture] + p.id}
                  className="qy-tex"
                  initial={{ opacity: 0, scale: 1.12 }}
                  animate={{ opacity: 1, scale: 1, transition: { duration: 1.4, ease: EASE } }}
                  exit={{ opacity: 0, transition: { duration: 0.8, ease: EASE } }}
                >
                  <Img k={TEXTURE[p.texture]} sizes="(max-width: 800px) 80vw, 520px" alt="" />
                </motion.div>
              </AnimatePresence>
              <motion.div className="qy-tint" animate={{ background: TINT[p.step] }} transition={{ duration: 1, ease: EASE }} />
            </div>
            <svg className="qy-ring" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="49.6" className="qy-ring-bg" />
              <circle
                key={i}
                cx="50"
                cy="50"
                r="49.6"
                pathLength={1}
                className="qy-ring-fill"
                style={{ animationDuration: CYCLE + 's', animationPlayState: running ? 'running' : 'paused' }}
              />
            </svg>
            <span className="qy-shadow" />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={p.id}
                className="qy-prod"
                initial={{ opacity: 0, y: 60, rotate: -8, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, rotate: 0, scale: 1, transition: { duration: 1.1, ease: EASE } }}
                exit={{ opacity: 0, y: -40, rotate: 6, scale: 0.96, transition: { duration: 0.45, ease: [0.4, 0, 1, 1] } }}
              >
                <div className="qy-bob">
                  <Img k={p.img} sizes="(max-width: 800px) 40vw, 260px" alt="" />
                </div>
              </motion.div>
            </AnimatePresence>
            <span className="qy-idx">
              <b>{String(i + 1).padStart(2, '0')}</b> / 0{PRODUCTS.length}
            </span>
          </div>

          {/* the facts for the current product */}
          <div className="qy-info" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={p.id} className="qy-info-in" initial="initial" animate="animate" exit="exit">
                <motion.p className="qy-step" {...line(0)}>
                  0{step.n} · {step.name}
                </motion.p>
                <motion.p className="qy-quote" {...line(1)}>
                  “{p.quote}”
                </motion.p>
                <motion.p className="qy-name" {...line(2)}>
                  {brand.name} <b>{p.name}</b>
                </motion.p>
                <motion.dl className="qy-spec" {...line(3)}>
                  <div>
                    <dt>Best for</dt>
                    <dd>{p.forLine}</dd>
                  </div>
                  <div>
                    <dt>Texture</dt>
                    <dd>{TEXTURE_NAME[p.texture]}</dd>
                  </div>
                  <div>
                    <dt>Size</dt>
                    <dd>{p.size}</dd>
                  </div>
                  <div>
                    <dt>Price</dt>
                    <dd>{money(p.price)}</dd>
                  </div>
                </motion.dl>
                <motion.div className="qy-cta" {...line(4)}>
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
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* the old story, kept as three quiet facts */}
        <ul className="qy-facts">
          {FACTS.map((f, n) => (
            <motion.li
              key={f.k}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.8, delay: n * 0.1, ease: EASE }}
            >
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
