import { useRef } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { ClipIn } from './ClipIn'

const SAY: [string, boolean][] = [
  ["We don't sell a shelf.", true],
  ['We sell an', false],
  ['order:', true],
  ['four steps, morning and night, from five brands that each do one job well.', false],
  ['Nothing doubled up, nothing extra.', true],
]

/** Words fill from grey to ink as the paragraph moves through the viewport. */
function Word({ w, i, total, p, strong }: { w: string; i: number; total: number; p: MotionValue<number>; strong: boolean }) {
  const start = i / total
  const color = useTransform(p, [start * 0.8, start * 0.8 + 0.12], ['#a29384', strong ? '#221b16' : '#6a5d52'])
  return (
    <motion.span style={{ color }} className={w === 'order:' ? 'ds-em' : undefined}>
      {w}{' '}
    </motion.span>
  )
}

const FIGS = [
  ['05', 'Brands', 'One or two products from each, never the whole catalogue.'],
  ['08', 'Products', 'At the price the brand itself charges. Checked December 2026.'],
  ['04', 'Steps', 'Cleanse, treat, hydrate, protect. Always in that order.'],
]

/** Nº 02 · Why Skinorder. Sylvane's quiet intro spread + Skinophy's grey/ink sentence + Sincère's figures. */
export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 45%'] })
  const words = SAY.flatMap(([t, strong]) => t.split(' ').map((w) => ({ w, strong })))

  return (
    <section id="about" className="ds d-sec" aria-labelledby="ds-k">
      <div className="d-wrap d-grid">
        <figure className="ds-fig">
          <ClipIn className="ds-img">
            <Img k="s/d-skin" sizes="(max-width: 900px) 60vw, 26vw" alt="Close-up of a face resting on one hand, freckles and pores visible" />
          </ClipIn>
          <figcaption className="mono d-fig">Fig. 02 · Skin as it is · Photo nana</figcaption>
        </figure>

        <div className="ds-body">
          <h2 className="mono d-k" id="ds-k">
            <b>Nº 02</b> Why Skinorder
          </h2>
          <p ref={ref} className="d-say ds-say">
            {words.map((x, i) => (
              <Word key={i} w={x.w} i={i} total={words.length} p={scrollYProgress} strong={x.strong} />
            ))}
          </p>
          <dl className="ds-figs">
            {FIGS.map(([n, k, t], i) => (
              <motion.div
                key={k}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ delay: i * 0.1, duration: 0.9, ease: EASE }}
              >
                <dt>
                  <span className="ds-n">{n}</span>
                  <span className="mono">{k}</span>
                </dt>
                <dd>{t}</dd>
              </motion.div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
