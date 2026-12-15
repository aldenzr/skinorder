import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { STEPS } from '../data/catalog'
import { SectionHead } from '../components/SectionHead'
import { EASE } from '../lib/Reveal'
import './Order.css'

const RULES = [
  { title: 'Start clean', body: 'Cleanser clears oil and sunscreen, so the next step reaches skin, not leftovers.', note: 'clears the surface' },
  { title: 'Thinnest first', body: 'Your treatment is the most watery layer. On clean skin it goes on evenly and nothing blocks it.', note: 'thinnest layer' },
  { title: 'Then seal it in', body: 'Moisturiser is thicker. On top, it keeps the treatment where it is and skin comfortable.', note: 'holds it in' },
  { title: 'Sunscreen, always last', body: 'Anything layered over SPF dilutes it. In the morning, it is the final step.', note: 'mornings, last' },
]

/** Leader geometry: (x,y) = point on the layer, ny = label baseline, bend = elbow x. */
const LEADERS = [
  { x: 46, y: 62.5, ny: 80, bend: 64 },
  { x: 50, y: 56.9, ny: 62, bend: 64 },
  { x: 53, y: 53.4, ny: 44, bend: 64 },
  { x: 49, y: 47.4, ny: 26, bend: 64 },
]

/** 06 · Why the order matters: scroll builds the routine as layers, thin to thick. */
export function Order() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [stage, setStage] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStage(v < 0.16 ? 0 : v < 0.4 ? 1 : v < 0.64 ? 2 : 3))
  const residue = useTransform(scrollYProgress, [0.02, 0.16], [1, 0])
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1])

  return (
    <section id="order" ref={ref} className="od" aria-labelledby="od-title">
      <div className="od-sticky">
        <div className="od-grid wrap">
          <div className="od-text">
            <SectionHead n="06" label="Why order matters" id="od-title" title={['Thin to thick.', <em key="e">Sunscreen last.</em>]} />
            <ol className="od-rules">
              {RULES.map((r, i) => (
                <li key={r.title} className={`step-${STEPS[i].id}${i === stage ? ' is-on' : ''}${i < stage ? ' is-done' : ''}`}>
                  <span className="od-n mono">0{i + 1}</span>
                  <div>
                    <h3>{r.title}</h3>
                    <p>{r.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="od-progress" aria-hidden>
              <motion.span style={{ scaleX: bar }} />
            </div>
          </div>

          <div className="od-visual" aria-hidden>
            <div className="od-circle">
              <div className="od-skin">
                <motion.div className="od-residue" style={{ opacity: residue }}>
                  {Array.from({ length: 14 }, (_, i) => (
                    <i key={i} style={{ left: `${6 + ((i * 37) % 88)}%`, top: `${8 + ((i * 53) % 20)}%`, scale: String(0.6 + ((i * 7) % 5) / 8) }} />
                  ))}
                </motion.div>
                <span className="mono od-skin-k">Skin</span>
              </div>
              {(['treat', 'hydrate', 'protect'] as const).map((id, n) => (
                <motion.div
                  key={id}
                  className={`od-layer od-${id} step-${id}`}
                  initial={false}
                  animate={stage >= n + 1 ? { y: 0, opacity: 1, scaleX: 1 } : { y: -70, opacity: 0, scaleX: 0.9 }}
                  transition={{ duration: 0.8, ease: EASE }}
                />
              ))}
            </div>
            {/* elbow leader lines from each label to its layer, in the square's 0–100 space */}
            <svg className="od-leaders" viewBox="0 0 100 100" preserveAspectRatio="none">
              {LEADERS.map((l, i) => (
                <motion.g key={i} initial={false} animate={{ opacity: stage >= i ? 1 : 0.2 }} transition={{ duration: 0.5 }}>
                  <polyline points={`${l.x},${l.y} ${l.bend},${l.ny} 100,${l.ny}`} />
                  <circle cx={l.x} cy={l.y} r="0.9" />
                </motion.g>
              ))}
            </svg>
            {RULES.map((r, i) => (
              <motion.p
                key={r.note}
                className={`od-note step-${STEPS[i].id}`}
                style={{ top: `calc(${LEADERS[i].ny}% - 46px)` }}
                initial={false}
                animate={{ opacity: stage >= i ? 1 : 0.25 }}
                transition={{ duration: 0.5 }}
              >
                <span className="mono">
                  0{i + 1} {STEPS[i].name}
                </span>
                {r.note}
              </motion.p>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
