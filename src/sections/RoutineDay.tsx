import { useMemo, useRef } from 'react'
import { AnimatePresence, LayoutGroup, animate, motion } from 'motion/react'
import { BRANDS, CONCERNS, PRODUCTS, buildRoutine, brandById, money, routineSummary, type Daypart } from '../data/catalog'
import { ConcernPicker } from '../components/ConcernPicker'
import { Img } from '../lib/Img'
import { Arrow, Moon, Sun } from '../components/icons'
import { useStore } from '../state/store'
import './RoutineDay.css'

const EASE = [0.22, 1, 0.36, 1] as const
const MIN = 7
const MAX = 22
const NIGHT_FROM = 18

/** sky keyframes: [hour, top-left, bottom-right] */
const SKY: [number, string, string][] = [
  [7, '#fff0cc', '#fbe2d6'],
  [9.5, '#fdf6ea', '#e8f0fa'],
  [13, '#fbf8f3', '#f0ecf8'],
  [16.5, '#fde9da', '#f6d6cf'],
  [18, '#eab6ad', '#8c79b0'],
  [19.5, '#4a3e7a', '#2b2953'],
  [22, '#1f2240', '#141628'],
]
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const A = hex(a)
  const B = hex(b)
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`
}
function sky(h: number) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, a0, b0] = SKY[i]
    const [h1, a1, b1] = SKY[i + 1]
    if (h <= h1) {
      const t = Math.max(0, (h - h0) / (h1 - h0))
      return [mix(a0, a1, t), mix(b0, b1, t)]
    }
  }
  return [SKY[SKY.length - 1][1], SKY[SKY.length - 1][2]]
}
const clock = (h: number) => {
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`
}

export function RoutineDay() {
  const { concern, setConcern, hour, setHour, addRoutine, setCartOpen } = useStore()
  const part: Daypart = hour < NIGHT_FROM ? 'am' : 'pm'
  const dark = hour >= 18.7
  const routine = useMemo(() => buildRoutine(concern, part), [concern, part])
  const inRail = new Set(routine.map((s) => s.product?.id).filter(Boolean) as string[])
  const sum = routineSummary(concern)
  const [c1, c2] = sky(hour)
  const anim = useRef<ReturnType<typeof animate> | null>(null)
  const cName = CONCERNS.find((c) => c.id === concern)!.name

  const goTo = (to: number) => {
    anim.current?.stop()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setHour(to)
    anim.current = animate(hour, to, { duration: 1.4, ease: EASE, onUpdate: (v) => setHour(Math.round(v * 4) / 4) })
  }

  const add = () => {
    addRoutine(concern)
    setTimeout(() => setCartOpen(true), 380)
  }

  return (
    <section id="routine" className={'rd' + (dark ? ' is-dark' : '')} style={{ '--c1': c1, '--c2': c2 } as React.CSSProperties} aria-labelledby="rd-title">
      <div className="rd-grid wrap">
        <div className="rd-ctrl">
          <p className="mono rd-k">02 · Your routine · {cName}</p>
          <h2 id="rd-title" className="serif rd-title">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={part} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.4, ease: EASE }}>
                {part === 'am' ? (
                  <>
                    Your morning, <em>in order.</em>
                  </>
                ) : (
                  <>
                    Your night, <em>in order.</em>
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </h2>

          <ConcernPicker value={concern} onChange={setConcern} className="rd-chips" label="Skin concern" />

          <div className="rd-clock">
            <div className="rd-time">
              <span className="serif" aria-hidden>
                {clock(hour)}
              </span>
              <span className="mono">
                {part === 'am' ? 'Morning' : 'Night'} routine · {routine.filter((s) => s.product).length} steps
              </span>
            </div>
            <div className="rd-range-wrap">
              <input
                type="range"
                className="rd-range"
                min={MIN}
                max={MAX}
                step={0.25}
                value={hour}
                onChange={(e) => {
                  anim.current?.stop()
                  setHour(Number(e.target.value))
                }}
                aria-label="Time of day"
                aria-valuetext={`${clock(hour)}, ${part === 'am' ? 'morning' : 'night'} routine`}
              />
              <span className="rd-thumb" style={{ '--p': (hour - MIN) / (MAX - MIN) } as React.CSSProperties} aria-hidden>
                {part === 'am' ? <Sun size={16} /> : <Moon size={16} />}
              </span>
            </div>
            <div className="rd-parts" role="group" aria-label="Jump to">
              <button aria-pressed={part === 'am'} onClick={() => goTo(8)}>
                <Sun size={15} /> Morning
              </button>
              <button aria-pressed={part === 'pm'} onClick={() => goTo(21.5)}>
                <Moon size={15} /> Night
              </button>
              <span className="rd-hint">Drag the day</span>
            </div>
          </div>

          <div className="rd-buy">
            <p className="rd-sum" aria-live="polite">
              {sum.count} products from {sum.brands} brands · {money(sum.total)}
              <br />
              <span>
                In a Skinorder routine box <b>{money(sum.box)}</b> <em>(demo, 10% off)</em>
              </span>
            </p>
            <button className="btn rd-add" onClick={add}>
              Add my routine
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
          </div>
        </div>

        <LayoutGroup id="routine">
          <div className="rd-stage">
            <div className="rd-shelf" aria-label="The brands we stock">
              {BRANDS.map((b) => (
                <div key={b.id} className="rd-brand">
                  <div className="rd-brand-items">
                    {PRODUCTS.filter((p) => p.brand === b.id).map((p) =>
                      inRail.has(p.id) ? (
                        <span key={p.id} className="rd-ghost" aria-hidden />
                      ) : (
                        <motion.div
                          key={p.id}
                          layoutId={'rd-' + p.id}
                          className="rd-shelf-item"
                          transition={{ duration: 0.75, ease: EASE }}
                          title={`${b.name} ${p.name}`}
                        >
                          <Img k={p.img} sizes="60px" alt={`${b.name} ${p.name}`} />
                        </motion.div>
                      ),
                    )}
                  </div>
                  <p className="mono rd-brand-name">{b.name}</p>
                </div>
              ))}
            </div>

            <div className="rd-thin mono" aria-hidden>
              <span>Thin</span>
              <i />
              <span>Thick</span>
            </div>

            <ol className="rd-rail">
              {routine.map((s, i) => (
                <li key={s.step.id} className={`rd-slot step-${s.step.id}` + (s.product ? '' : ' is-empty')}>
                  <div className="rd-slot-head">
                    <span className="rd-n">{s.step.n}</span>
                    <span className="rd-step">{s.step.name}</span>
                  </div>
                  <div className="rd-slot-img">
                    {s.product ? (
                      <motion.div
                        key={s.product.id}
                        layoutId={'rd-' + s.product.id}
                        className="rd-rail-item"
                        transition={{ duration: 0.8, ease: EASE, delay: i * 0.07 }}
                      >
                        <Img k={s.product.img} sizes="(max-width: 700px) 30vw, 160px" alt="" />
                      </motion.div>
                    ) : (
                      <motion.div className="rd-rest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
                        <Moon size={22} />
                        <p>Sunscreen rests tonight.</p>
                      </motion.div>
                    )}
                  </div>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={s.product?.id ?? 'rest'}
                      className="rd-slot-info"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3, delay: 0.25 + i * 0.05 }}
                    >
                      {s.product ? (
                        <>
                          <p className="mono">{brandById(s.product.brand).name}</p>
                          <p className="rd-pname">{s.product.short}</p>
                          <p className="rd-pmeta">
                            {s.product.size} · {money(s.product.price)}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="mono">Protect</p>
                          <p className="rd-pname">Morning only</p>
                          <p className="rd-pmeta">Back at 07:00</p>
                        </>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </li>
              ))}
            </ol>
          </div>
        </LayoutGroup>
      </div>
    </section>
  )
}
