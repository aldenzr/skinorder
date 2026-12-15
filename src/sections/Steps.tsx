import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PRODUCTS, STEPS, brandById, money, type StepId } from '../data/catalog'
import { SectionHead } from '../components/SectionHead'
import { Img } from '../lib/Img'
import { EASE, Reveal } from '../lib/Reveal'
import { Arrow, Back } from '../components/icons'
import { useStore } from '../state/store'
import './Steps.css'

const DETAIL: Record<StepId, { why: string; texture: string; img: string; alt: string }> = {
  cleanse: {
    why: 'Lifts oil, sunscreen and the day, so whatever comes next lands on skin, not residue.',
    texture: 'Gel',
    img: 's/tex-gel',
    alt: 'Clear cleansing gel with small air bubbles',
  },
  treat: {
    why: 'The concentrated step. Thin and targeted, it goes on clean skin before anything heavier.',
    texture: 'Liquid or serum',
    img: 's/tex-serum',
    alt: 'A pipette releasing a drop of serum',
  },
  hydrate: {
    why: 'Holds the treatment in and keeps skin comfortable: a gel by day, a richer cream at night.',
    texture: 'Gel cream or cream',
    img: 's/tex-cream',
    alt: 'A single swipe of white cream',
  },
  protect: {
    why: 'Sunscreen goes on last, every morning, so nothing on top of it thins it out.',
    texture: 'Lotion',
    img: 's/tex-lotion',
    alt: 'A line of sunscreen lotion on an arm',
  },
}

/** 03 · Four steps: a numbered timeline in the four step colours. */
export function Steps() {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const { setShop } = useStore()
  const step = STEPS[i]
  const d = DETAIL[step.id]
  const products = PRODUCTS.filter((p) => p.step === step.id)

  const go = (n: number, focus = false) => {
    const next = (n + STEPS.length) % STEPS.length
    setDir(next > i ? 1 : -1)
    setI(next)
    if (focus) tabs.current[next]?.focus()
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(i + 1, true)
    else if (e.key === 'ArrowLeft') go(i - 1, true)
    else return
    e.preventDefault()
  }
  const shopStep = () => {
    setShop({ step: step.id, brand: 'all' })
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id="steps" className="sec st-sec" aria-labelledby="st-title">
      <div className="wrap">
        <div className="st is-dark-sec">
          <SectionHead
            n="03"
            label="Four steps"
            id="st-title"
            title={['Four steps.', <em key="e">Always this order.</em>]}
            aside={<p>Every Skinorder routine follows the same four steps. Only the Treat step changes with your skin. The rest stays the same.</p>}
          />

          {/* the line */}
          <div className="st-line" role="tablist" aria-label="Routine steps">
            <span className="st-track" aria-hidden>
              <motion.span className="st-fill" animate={{ scaleX: i / (STEPS.length - 1) }} transition={{ duration: 0.8, ease: EASE }} />
            </span>
            {STEPS.map((s, n) => (
              <button
                key={s.id}
                ref={(el) => {
                  tabs.current[n] = el
                }}
                role="tab"
                id={`st-tab-${s.id}`}
                aria-selected={n === i}
                aria-controls="st-panel"
                tabIndex={n === i ? 0 : -1}
                className={`st-node step-${s.id}${n <= i ? ' is-past' : ''}`}
                onClick={() => go(n)}
                onKeyDown={onKey}
              >
                <span className="st-dot">{s.n}</span>
                <span className="st-name">{s.name}</span>
              </button>
            ))}
          </div>

          <div id="st-panel" role="tabpanel" aria-labelledby={`st-tab-${step.id}`} className={`st-panel step-${step.id}`}>
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={step.id}
                className="st-copy"
                custom={dir}
                initial={{ opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -24 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <p className="mono st-when">
                  0{step.n} · {step.when}
                </p>
                <h3 className="serif st-h">{step.name}</h3>
                <p className="st-line-copy">{step.line}</p>
                <p className="st-why">{d.why}</p>
                <dl className="st-facts">
                  <div>
                    <dt className="mono">Texture</dt>
                    <dd>{d.texture}</dd>
                  </div>
                  <div>
                    <dt className="mono">On the shelf</dt>
                    <dd>
                      {products.length} {products.length === 1 ? 'product' : 'products'}
                    </dd>
                  </div>
                </dl>
              </motion.div>
            </AnimatePresence>

            <div className="st-tex">
              <AnimatePresence initial={false}>
                <motion.div
                  key={step.id}
                  className="st-tex-img"
                  initial={{ clipPath: 'inset(0% 0% 0% 100% round 24px)' }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0% round 24px)' }}
                  exit={{ opacity: 0, transition: { delay: 0.75, duration: 0.01 } }}
                  transition={{ duration: 0.85, ease: EASE }}
                >
                  <Img k={d.img} sizes="(max-width: 900px) 90vw, 30vw" alt={d.alt} />
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="st-prods">
              <AnimatePresence mode="popLayout" initial={false}>
                {products.map((p, n) => (
                  <motion.div
                    key={p.id}
                    className="st-prod"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12, transition: { duration: 0.2 } }}
                    transition={{ delay: 0.1 + n * 0.06, duration: 0.6, ease: EASE }}
                  >
                    <span className="st-prod-img">
                      <Img k={p.img} sizes="64px" alt="" />
                    </span>
                    <span>
                      <span className="mono st-prod-b">{brandById(p.brand).name}</span>
                      <span className="st-prod-n">{p.short}</span>
                    </span>
                    <span className="st-prod-p">{money(p.price)}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              <button className="link-u st-shop" onClick={shopStep}>
                Shop {step.name.toLowerCase()} <Arrow />
              </button>
            </div>
          </div>

          <Reveal className="st-nav" y={8}>
            <span className="mono">
              0{i + 1} / 0{STEPS.length}
            </span>
            <button className="round-btn" onClick={() => go(i - 1)} aria-label="Previous step">
              <Back />
            </button>
            <button className="round-btn" onClick={() => go(i + 1)} aria-label="Next step">
              <Arrow />
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
