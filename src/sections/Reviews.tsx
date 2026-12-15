import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CONCERNS, brandById, routineProducts, type ConcernId } from '../data/catalog'
import { SectionHead } from '../components/SectionHead'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { Arrow, Back } from '../components/icons'
import './Reviews.css'

/** Demo reviews written for this concept. Not real customers. */
const REVIEWS: { quote: string; name: string; concern: ConcernId; weeks: number }[] = [
  {
    quote: 'I used to buy whatever was trending. Now I own four things, I know the order, and I stopped guessing.',
    name: 'Maya R.',
    concern: 'breakouts',
    weeks: 6,
  },
  {
    quote: 'The night cream is the first moisturiser I have actually finished. The order card in the box helped more than I expected.',
    name: 'Lena K.',
    concern: 'dryness',
    weeks: 10,
  },
  {
    quote: 'Being told which step to skip at night was, oddly, the most useful part.',
    name: 'Sam O.',
    concern: 'redness',
    weeks: 4,
  },
  {
    quote: "I didn't know the vitamin C went before moisturiser. Small thing, but my mornings are quicker now.",
    name: 'Priya D.',
    concern: 'dullness',
    weeks: 8,
  },
]

const ACCENT: Record<ConcernId, string> = { breakouts: '#d6eedf', dullness: '#fbe3c6', dryness: '#d8e6f8', redness: '#f4dbe2' }

/** 08 · Reviews (demo). */
export function Reviews() {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const r = REVIEWS[i]
  const products = routineProducts(r.concern)
  const concern = CONCERNS.find((c) => c.id === r.concern)!
  const go = (d: number) => {
    setDir(d)
    setI((n) => (n + d + REVIEWS.length) % REVIEWS.length)
  }

  return (
    <section className="sec rv" aria-labelledby="rv-title">
      <div className="wrap">
        <SectionHead
          n="08"
          label="Notes from customers · demo"
          id="rv-title"
          title={['Fewer products.', <em key="e">Less guessing.</em>]}
          aside={<p>These reviews are written for this concept to show how the section works. They are not from real customers.</p>}
        />

        <div className="rv-grid" role="group" aria-roledescription="carousel" aria-label="Demo reviews">
          <motion.div className="rv-art" animate={{ backgroundColor: ACCENT[r.concern] }} transition={{ duration: 0.8, ease: EASE }}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={r.concern} className="rv-shelf" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
                {products.map((p, n) => (
                  <motion.span
                    key={p.id}
                    className="rv-p"
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.05 + n * 0.07, type: 'spring', stiffness: 150, damping: 18 }}
                  >
                    <Img k={p.img} sizes="120px" alt={`${brandById(p.brand).name} ${p.short}`} />
                  </motion.span>
                ))}
              </motion.div>
            </AnimatePresence>
            <p className="mono rv-art-k">
              {concern.name} routine · {products.length} products
            </p>
          </motion.div>

          <div className="rv-body">
            <p className="rv-stars" aria-label="Five out of five (demo)">
              {'★★★★★'}
            </p>
            <div className="rv-quote-wrap" aria-live="polite">
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.figure
                  key={i}
                  custom={dir}
                  initial={{ opacity: 0, y: dir * 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: dir * -20 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <blockquote className="serif rv-quote">“{r.quote}”</blockquote>
                  <figcaption>
                    <span className="rv-name">{r.name}</span>
                    <span className="mono">
                      {concern.name} routine · {r.weeks} weeks
                    </span>
                  </figcaption>
                </motion.figure>
              </AnimatePresence>
            </div>
            <div className="rv-nav">
              <div className="rv-dots" aria-hidden>
                {REVIEWS.map((_, n) => (
                  <span key={n} className={n === i ? 'is-on' : ''} />
                ))}
              </div>
              <span className="mono rv-count">
                0{i + 1} / 0{REVIEWS.length}
              </span>
              <button className="round-btn" onClick={() => go(-1)} aria-label="Previous review">
                <Back />
              </button>
              <button className="round-btn" onClick={() => go(1)} aria-label="Next review">
                <Arrow />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
