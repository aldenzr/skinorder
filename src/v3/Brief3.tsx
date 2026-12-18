import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PRODUCTS, STEPS, buildRoutine, type Daypart, type StepId } from '../data/catalog'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'

/* ── 02 · Your routine: a morning and a night, told in pictures ─────────────
   One large photograph per half of the day, a small texture still set off to the
   side, and the steps as a quiet numbered sequence. A Morning / Night switch turns
   the whole section from soft white to warm dark; the photographs wipe across.
   Only the Treat step follows the concern; prices live in the Bag, not here. */
const DAY = {
  am: {
    name: 'Morning',
    photo: 's/r-morning',
    tex: 's/hands',
    kicker: 'Morning ritual',
    head: 'A softer start to your day.',
    body: 'A gentle cleanse, skin-loving care, and everyday protection for the day ahead.',
  },
  pm: {
    name: 'Night',
    photo: 's/r-night',
    tex: 's/d-leaf',
    kicker: 'Night ritual',
    head: 'Time to slow things down.',
    body: 'Cleanse away the day, take a quiet moment for yourself, and let your skin rest.',
  },
} as const


export function YourRoutine() {
  const { hour, picked } = useStore()
  const [part, setPart] = useState<Daypart>('am')
  // steps in this half of the day: four in the morning, three at night
  const count = buildRoutine(picked ?? 'breakouts', part).filter((x) => x.product).length
  // "See my day" in the Consult sets the hour: open on the matching half of the day
  const [seenHour, setSeenHour] = useState(hour)
  if (hour !== seenHour) {
    setSeenHour(hour)
    setPart(hour >= 18 || hour < 4 ? 'pm' : 'am')
  }
  const d = DAY[part]
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const parts: Daypart[] = ['am', 'pm']
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const n: Daypart = part === 'am' ? 'pm' : 'am'
    setPart(n)
    tabs.current[parts.indexOf(n)]?.focus()
  }
  return (
    <section className={'ry ry-is-' + part} id="routine" aria-labelledby="ry-title">
      <div className="ry-in">
        <header className="ry-head">
          <motion.h2
            id="ry-title"
            className="ry-title"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            Your routine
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
                {part === x && <motion.span layoutId="ry-sw-bar" className="ry-sw-bar" transition={{ duration: 0.7, ease: EASE }} aria-hidden />}
              </button>
            ))}
          </div>
        </header>

        <div className="ry-body" id="ry-panel" role="tabpanel" aria-labelledby={'ry-tab-' + part}>
          {/* two photographs: a portrait, and a smaller detail set higher, just overlapping it.
              Both halves of the day stay mounted; the chosen one wipes up over the other. */}
          <motion.div
            className="ry-pics"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 1.1, ease: EASE }}
          >
            <figure className="ry-main">
              {parts.map((x) => (
                <div key={x} className={'ry-shot' + (x === part ? ' is-on' : '')} aria-hidden={x !== part}>
                  <Img k={DAY[x].photo} sizes="(max-width: 800px) 68vw, 380px" alt="" />
                </div>
              ))}
            </figure>
            <figure className="ry-tex" aria-hidden>
              {parts.map((x) => (
                <div key={x} className={'ry-shot ry-shot-late' + (x === part ? ' is-on' : '')}>
                  <Img k={DAY[x].tex} sizes="(max-width: 800px) 40vw, 200px" alt="" />
                </div>
              ))}
            </figure>
          </motion.div>

          <div className="ry-side">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={part}
                className="ry-seq"
                initial="off"
                animate="on"
                exit="out"
                variants={{ on: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}
              >
                <motion.h3 className="ry-head2" variants={RISE}>
                  {d.head}
                </motion.h3>
                <motion.p className="ry-body-t" variants={RISE}>
                  {d.body}
                </motion.p>
              </motion.div>
            </AnimatePresence>

          </div>
        </div>

        <motion.footer
          className="ry-sign"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 1 }}
          transition={{ duration: 1.2, delay: 0.2, ease: EASE }}
        >
          <span className="ry-sign-l">
            <span className="ry-sign-t">A daily ritual, made for your skin.</span>
          </span>
          <span className="ry-sign-n" aria-label={`${count} steps`}>
            01 — {String(count).padStart(2, '0')}
          </span>
        </motion.footer>
      </div>
    </section>
  )
}

const RISE = {
  off: { opacity: 0, y: 16 },
  on: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
  out: { opacity: 0, y: -8, transition: { duration: 0.3, ease: EASE } },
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
