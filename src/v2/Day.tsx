import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react'
import { CONCERNS, STEPS, brandById, buildRoutine, money, type StepId } from '../data/catalog'
import { Img } from '../lib/Img'
import { ClipIn } from './ClipIn'
import { useStore } from '../state/store'

const PLATE: Record<StepId, { k: string; alt: string; credit: string; pos: string }> = {
  cleanse: { k: 's/d-arm', alt: 'Water drops on forearms in warm light', credit: 'Victoria Rudik', pos: '50% 60%' },
  treat: { k: 's/d-glow', alt: 'Close portrait, light on cheekbone and lips', credit: 'Polina Kovaleva', pos: '50% 35%' },
  hydrate: { k: 's/d-neck', alt: 'Soft focus on cheek, jaw and neck', credit: 'Valeria Boltneva', pos: '50% 40%' },
  protect: { k: 's/d-profile', alt: 'Profile with eyes closed, low sun from behind', credit: 'Nikolina', pos: '50% 30%' },
}
const WHY: Record<StepId, string> = {
  cleanse: 'Clears oil, sunscreen and the day, so whatever follows lands on skin, not residue.',
  treat: 'The thinnest, most watery layer goes on first, while skin is clean.',
  hydrate: 'Thicker, so it seals the treatment in. Lighter by day, richer at night.',
  protect: 'Last, every morning. Anything layered over SPF dilutes it.',
}

/** Nº 03 · The order. Skinophy's numbered line, set as four editorial plates that light up in sequence. */
export function Day() {
  const { picked } = useStore()
  const concern = picked ?? 'breakouts'
  const am = buildRoutine(concern, 'am')
  const pm = buildRoutine(concern, 'pm')
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] })
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24 })
  const sun = useTransform(p, [0, 1], ['0%', '100%'])
  const [active, setActive] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (v) => setActive(Math.min(3, Math.max(0, Math.floor(v * 4.2)))))

  return (
    <section id="order" className="dd d-sec" aria-labelledby="dd-title">
      <div className="d-wrap">
        <div className="d-grid dd-head">
          <p className="mono d-k dd-k">
            <b>Nº 03</b> The order
          </p>
          <h2 id="dd-title" className="d-display dd-title">
            Thin to thick.
            <br />
            Morning to <em>night.</em>
          </h2>
          <p className="dd-aside">
            Every Skinorder routine is the same four steps in the same order. Only the Treat step changes with your skin
            {picked ? (
              <>
                {' '}
                — here, for <b>{CONCERNS.find((c) => c.id === picked)!.name.toLowerCase()}</b>.
              </>
            ) : (
              '.'
            )}
          </p>
        </div>

        <div ref={ref} className="dd-track">
          <div className="dd-line" aria-hidden>
            <motion.span className="dd-line-fill" style={{ scaleX: p }} />
            <motion.span className="dd-sun" style={{ left: sun }} />
          </div>
          <ol className="dd-cols">
            {STEPS.map((s, i) => {
              const a = am[i].product
              const b = pm[i].product
              const same = a && b && a.id === b.id
              return (
                <li key={s.id} className={'dd-col' + (i <= active ? ' is-lit' : '')}>
                  <ClipIn className="dd-plate" delay={i * 0.12}>
                    <Img k={PLATE[s.id].k} sizes="(max-width: 900px) 80vw, 24vw" alt={PLATE[s.id].alt} style={{ objectPosition: PLATE[s.id].pos }} />
                  </ClipIn>
                  <p className="mono dd-credit">Photo {PLATE[s.id].credit}</p>
                  <p className="dd-n">0{s.n}</p>
                  <h3 className="dd-name">{s.name}</h3>
                  <p className="dd-why">{WHY[s.id]}</p>
                  <ul className="dd-prods">
                    {same ? (
                      <li>
                        <span className="mono">AM · PM</span>
                        <span>
                          {brandById(a.brand).name} <i>{a.short}</i>
                        </span>
                        <span className="mono">{money(a.price)}</span>
                      </li>
                    ) : (
                      <>
                        {a && (
                          <li>
                            <span className="mono">AM</span>
                            <span>
                              {brandById(a.brand).name} <i>{a.short}</i>
                            </span>
                            <span className="mono">{money(a.price)}</span>
                          </li>
                        )}
                        {b ? (
                          <li>
                            <span className="mono">PM</span>
                            <span>
                              {brandById(b.brand).name} <i>{b.short}</i>
                            </span>
                            <span className="mono">{money(b.price)}</span>
                          </li>
                        ) : (
                          <li className="dd-skip">
                            <span className="mono">PM</span>
                            <span>Skip at night</span>
                            <span />
                          </li>
                        )}
                      </>
                    )}
                  </ul>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
