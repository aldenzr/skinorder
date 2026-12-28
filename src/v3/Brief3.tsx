import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { PRODUCTS, STEPS, buildRoutine, type Daypart, type StepId } from '../data/catalog'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'

/* ── 02 · Your routine: a morning and a night, told in pictures ─────────────
   One headline, a small Morning / Night tray, then two photographs side by side:
   a large portrait and a smaller detail. A short line and the step count sit under
   the small photograph (under both on phones). The switch turns the section from
   warm ivory to warm taupe; the photographs wipe across and the words cross-fade.
   Only the Treat step follows the concern; prices live in the Bag, not here. */
const DAY = {
  am: {
    name: 'Morning',
    photo: 's/hero-a2',
    tex: 's/tex-lotion',
    body: 'Refresh, hydrate and prepare your skin for the day ahead, in a few light, gentle steps.',
  },
  pm: {
    name: 'Night',
    photo: 's/d-night',
    tex: 's/r-night',
    body: 'Calm and nourish your skin at the end of the day, and let it restore overnight.',
  },
} as const

export function YourRoutine() {
  const { hour, picked } = useStore()
  const [part, setPart] = useState<Daypart>('am')
  // steps in each half of the day: four in the morning, three at night
  const count = (x: Daypart) => buildRoutine(picked ?? 'breakouts', x).filter((s) => s.product).length
  // "See my day" in the Consult sets the hour: open on the matching half of the day
  const [seenHour, setSeenHour] = useState(hour)
  if (hour !== seenHour) {
    setSeenHour(hour)
    setPart(hour >= 18 || hour < 4 ? 'pm' : 'am')
  }
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const parts: Daypart[] = ['am', 'pm']
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const n: Daypart = part === 'am' ? 'pm' : 'am'
    setPart(n)
    tabs.current[parts.indexOf(n)]?.focus()
  }
  // Morning and Night words share one cell, so nothing moves when they change
  const swap = (f: (x: Daypart) => React.ReactNode) =>
    parts.map((x) => (
      <span key={x} className={'ry-v' + (x === part ? ' is-on' : '')} aria-hidden={x !== part}>
        {f(x)}
      </span>
    ))
  // both halves of the day stay mounted; the chosen one wipes up over the other
  const shots = (k: 'photo' | 'tex', sizes: string, late?: boolean) =>
    parts.map((x) => (
      <div
        key={x}
        className={'ry-shot ry-shot-' + x + (late ? ' ry-shot-late' : '') + (x === part ? ' is-on' : '')}
        aria-hidden={x !== part}
      >
        <Img k={DAY[x][k]} sizes={sizes} alt="" />
      </div>
    ))
  return (
    <section className={'ry ry-is-' + part} id="routine" aria-labelledby="ry-title">
      <div className="ry-in">
        <motion.h2
          id="ry-title"
          className="ry-title"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          A softer start <br className="ry-br" />
          to your day.
        </motion.h2>
        <div className="ry-switch" role="tablist" aria-label="Time of day">
          {parts.map((x, i) => (
            <button
              key={x}
              ref={(el) => {
                tabs.current[i] = el
              }}
              role="tab"
              id={'ry-tab-' + x}
              aria-selected={part === x}
              aria-controls="ry-panel"
              tabIndex={part === x ? 0 : -1}
              className="ry-sw"
              onClick={() => setPart(x)}
              onKeyDown={onKey}
            >
              {DAY[x].name}
            </button>
          ))}
        </div>

        <motion.div
          className="ry-body"
          id="ry-panel"
          role="tabpanel"
          aria-labelledby={'ry-tab-' + part}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1.1, ease: EASE }}
        >
          <figure className="ry-main">{shots('photo', '(max-width: 600px) 62vw, 680px')}</figure>
          <div className="ry-side">
            <figure className="ry-tex" aria-hidden>
              {shots('tex', '(max-width: 600px) 38vw, 380px', true)}
            </figure>
            <div className="ry-words">
              <p className="ry-body-t ry-swap">{swap((x) => DAY[x].body)}</p>
              <p className="ry-n ry-swap">{swap((x) => `${count(x)} steps`)}</p>
            </div>
          </div>
          {/* the step count again, oversized and quiet, in the open space on wide screens */}
          <p className="ry-big ry-swap" aria-hidden>
            {swap((x) => String(count(x)).padStart(2, '0'))}
          </p>
        </motion.div>
      </div>
    </section>
  )
}

/* ── 05 · The line, by step (was "shop by brand": Skinorder is now one own line) ───── */
export function BrandRows() {
  const { setShop } = useStore()
  const shopStep = (id: StepId) => {
    setShop({ step: id, brand: 'all' })
    document.getElementById('shelf')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <div className="ob" id="line">
      <h3 className="o-fine ob-k">The line, by step</h3>
      <ul className="ob-list">
        {STEPS.map((st, n) => {
          const count = PRODUCTS.filter((p) => p.step === st.id).length
          return (
            <motion.li
              key={st.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.8, delay: n * 0.06, ease: EASE }}
            >
              <button className="o-pill o-pill-line os-brand" onClick={() => shopStep(st.id)}>
                {String(st.n).padStart(2, '0')} {st.name}
              </button>
              <p className="ob-line">
                {st.line} {count} {count === 1 ? 'product' : 'products'}.
              </p>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
