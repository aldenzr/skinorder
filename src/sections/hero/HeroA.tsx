import { useEffect, useRef } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { CONCERNS, brandById, buildRoutine, money, routineSummary, type ConcernId } from '../../data/catalog'
import { ConcernPicker } from '../../components/ConcernPicker'
import { Img } from '../../lib/Img'
import { Arrow } from '../../components/icons'
import { useStore } from '../../state/store'
import './HeroA.css'

const EASE = [0.22, 1, 0.36, 1] as const

/* Orbit geometry, in the stage's 620 × 760 SVG space. Must match the ellipse drawn below. */
const CX = 310, CY = 440, RX = 300, RY = 118, ROT = (-12 * Math.PI) / 180
const point = (t: number) => {
  const x = RX * Math.cos(t), y = RY * Math.sin(t)
  return [CX + x * Math.cos(ROT) - y * Math.sin(ROT), CY + x * Math.sin(ROT) + y * Math.cos(ROT)]
}
const angleAt = (px: number, py: number) => {
  const dx = px - CX, dy = py - CY
  const ux = dx * Math.cos(-ROT) - dy * Math.sin(-ROT)
  const uy = dx * Math.sin(-ROT) + dy * Math.cos(-ROT)
  return Math.atan2(uy / RY, ux / RX)
}
/** Stops on the front arc, left to right (percent of the stage). Same order as CONCERNS. */
const STOPS: [number, number][] = [
  [7.6, 71.19],
  [35.94, 75.05],
  [71.4, 68.9],
  [95.37, 55.97],
]
const STOP_T = STOPS.map(([x, y]) => angleAt((x / 100) * 620, (y / 100) * 760))
/** Where the travelling ring waits before the first pick: the right end of the front arc. */
const START_T = angleAt(603.4, 377.6)

/** A ring that travels along the orbit to the chosen stop. */
function Comet({ picked }: { picked: ConcernId | null }) {
  const t = useMotionValue(START_T)
  const cx = useTransform(t, (v) => point(v)[0])
  const cy = useTransform(t, (v) => point(v)[1])
  const seen = useRef(false)
  useEffect(() => {
    if (!picked) return
    const target = STOP_T[CONCERNS.findIndex((c) => c.id === picked)]
    const c = animate(t, target, { duration: seen.current ? 0.9 : 1.2, ease: EASE })
    seen.current = true
    return () => c.stop()
  }, [picked, t])
  return (
    <svg className="ha-orbit ha-comet" viewBox="0 0 620 760" aria-hidden>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: picked ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <motion.circle cx={cx} cy={cy} r="26" className="ha-comet-glow" />
        <motion.circle cx={cx} cy={cy} r="17" className="ha-comet-ring" />
      </motion.g>
    </svg>
  )
}

/** Hero A, "Orbit": portrait in a tilted ellipse, four concern nodes on an orbit around it. */
export function HeroA() {
  const { picked, setPicked, openConsult } = useStore()
  const routine = picked ? buildRoutine(picked, 'am') : null
  const sum = picked ? routineSummary(picked) : null
  const treat = routine?.[1].product

  return (
    <section className="ha" id="top" aria-labelledby="ha-title" data-c={picked ?? 'none'}>
      <div className="ha-aura" aria-hidden />
      <div className="ha-grid wrap">
        <div className="ha-copy">
          <motion.p className="mono ha-eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.6 }}>
            A routine store · five brands we trust
          </motion.p>
          <h1 id="ha-title" className="serif ha-title">
            {['Pick your skin.', 'Get your <em>steps.</em>'].map((l, i) => (
              <span className="ha-line" key={i}>
                <motion.span
                  initial={{ y: '105%' }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.15 + i * 0.12, duration: 0.9, ease: EASE }}
                  dangerouslySetInnerHTML={{ __html: l }}
                />
              </span>
            ))}
          </h1>
          <motion.p className="ha-sub muted" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.7, ease: EASE }}>
            Tell us what's bothering your skin. We'll build your morning and night routine from the brands we trust, step by step.
          </motion.p>

          <ConcernPicker value={picked} onChange={setPicked} className="ha-chips" />

          <motion.div className="ha-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.7, ease: EASE }}>
            <button className="btn" onClick={() => openConsult(picked ? { concern: picked } : {})}>
              {picked ? 'Build my routine' : 'Find your routine'}
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
            <a href="#shop" className="btn-ghost">
              Shop by step
            </a>
          </motion.div>
        </div>

        <div className="ha-stage">
          {/* back half of the orbit, behind the portrait */}
          <svg className="ha-orbit ha-orbit-back" viewBox="0 0 620 760" aria-hidden>
            <motion.ellipse
              cx="310"
              cy="440"
              rx="300"
              ry="118"
              transform="rotate(-12 310 440)"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.5, duration: 1.6, ease: EASE }}
            />
          </svg>

          <motion.div
            className="ha-mask"
            initial={{ clipPath: 'ellipse(0% 0% at 50% 60%)' }}
            animate={{ clipPath: 'ellipse(50% 50% at 50% 50%)' }}
            transition={{ delay: 0.1, duration: 1.3, ease: EASE }}
          >
            <motion.div className="ha-photo" initial={{ scale: 1.18 }} animate={{ scale: 1 }} transition={{ delay: 0.1, duration: 1.8, ease: EASE }}>
              <Img k="s/hero-a2" sizes="(max-width: 900px) 80vw, 520px" alt="Woman with eyes closed in soft blush light" priority />
            </motion.div>
            <div className="ha-wash" aria-hidden />
          </motion.div>

          {/* front half of the orbit, over the portrait */}
          <svg className="ha-orbit ha-orbit-front" viewBox="0 0 620 760" aria-hidden>
            <motion.path
              d="M 603.4 377.6 A 300 118 -12 0 1 16.6 502.4"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.7, duration: 1.4, ease: EASE }}
            />
          </svg>

          <Comet picked={picked} />

          <ConcernPicker
            value={picked}
            onChange={setPicked}
            label="Choose a skin concern"
            className="ha-nodes"
            chipClass="ha-node"
            renderChip={(c, sel) => (
              <>
                <motion.span className="ha-node-dot" animate={{ scale: sel ? 1 : 0.55 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }} />
                <span className="ha-node-label">{c.name}</span>
              </>
            )}
          />

          <AnimatePresence mode="popLayout">
            {treat && (
              <motion.div
                key={treat.id}
                className="ha-treat step-treat"
                initial={{ opacity: 0, y: 40, rotate: 14, scale: 0.86 }}
                animate={{ opacity: 1, y: 0, rotate: 5, scale: 1 }}
                exit={{ opacity: 0, y: -24, rotate: -6, scale: 0.9, transition: { duration: 0.35, ease: EASE } }}
                transition={{ type: 'spring', stiffness: 170, damping: 20 }}
              >
                <motion.div className="ha-treat-float" animate={{ y: [0, -7, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
                  <motion.div
                    className="ha-treat-img"
                    initial={{ y: -26, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.15, type: 'spring', stiffness: 200, damping: 16 }}
                  >
                    <Img k={treat.img} sizes="140px" alt={`${brandById(treat.brand).name} ${treat.name}`} />
                  </motion.div>
                  <p className="mono ha-treat-k">02 · Treat · {CONCERNS.find((c) => c.id === picked)!.name}</p>
                  <p className="ha-treat-name">{treat.short}</p>
                  <p className="ha-treat-meta">
                    {brandById(treat.brand).name} · {money(treat.price)}
                  </p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.aside
            className="ha-card"
            aria-live="polite"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.8, ease: EASE }}
          >
            <p className="mono ha-card-k">{picked ? `Your morning · ${CONCERNS.find((c) => c.id === picked)!.name}` : 'Four steps, in order'}</p>
            <ol>
              {buildRoutine(picked ?? 'breakouts', 'am').map((s, i) => (
                <li key={s.step.id} className={`step-${s.step.id}`}>
                  <span className="ha-card-n">{s.step.n}</span>
                  <span className="ha-card-step">{s.step.name}</span>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={picked ? s.product?.id : 'none'}
                      className="ha-card-prod"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.3, delay: picked ? i * 0.06 : 0 }}
                    >
                      {picked && s.product ? brandById(s.product.brand).name : '—'}
                    </motion.span>
                  </AnimatePresence>
                </li>
              ))}
            </ol>
            {sum && (
              <p className="ha-card-sum">
                {sum.count} products · {sum.brands} brands · <b>{money(sum.total)}</b>
              </p>
            )}
          </motion.aside>
        </div>
      </div>
    </section>
  )
}
