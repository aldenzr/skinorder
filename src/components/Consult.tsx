import { Fragment, useCallback, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, animate, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { CONCERNS, PLAN_LABEL, PRODUCTS, brandById, buildRoutine, money, routineSummary, type Daypart, type Product } from '../data/catalog'
import { QUESTIONS, SUGGEST, fitFor, fitNote, isComplete, label, loadAnswers, saveAnswers, tipFor, whyFor, type Answers, type QuestionId } from '../data/consult'
import { routineKey, useStore, type ConsultOpen } from '../state/store'
import { goTo } from '../lib/goTo'
import { Img } from '../lib/Img'
import { Lockup } from './Logo'
import { Arrow, Back, Close, Moon, Sun } from './icons'
import './Consult.css'

const EASE = [0.22, 1, 0.36, 1] as const
type Stage = number | 'building' | 'results'
/** The current (v3) site dresses the consult in its quieter result-screen language (result3.css, consult3.css). */
const isV3 = () => document.documentElement.classList.contains('v3')
/** v3 motion: content leaves quickly on an ease-in, the next arrives on the site's ease-out */
const EASE_IN = [0.4, 0, 0.7, 0.2] as const

/** The Skin Consult: a guided, four-question routine finder that ends in a shoppable routine. */
export function Consult() {
  const { consult } = useStore()
  return <AnimatePresence>{consult && <Panel key="consult" init={consult} />}</AnimatePresence>
}

function initialState(init: ConsultOpen): { answers: Answers; stage: Stage } {
  const saved = loadAnswers()
  if (init.concern) return { answers: { ...saved, concern: init.concern }, stage: 0 }
  if (init.product) return { answers: {}, stage: 0 }
  if (isComplete(saved)) return { answers: saved, stage: 'results' }
  return { answers: init.results ? saved : {}, stage: 0 }
}

function Panel({ init }: { init: ConsultOpen }) {
  const { closeConsult } = useStore()
  const reduce = useReducedMotion()
  const [{ answers: a0, stage: s0 }] = useState(() => initialState(init))
  const [answers, setAnswers] = useState<Answers>(a0)
  const [stage, setStage] = useState<Stage>(s0)
  const [dir, setDir] = useState(1)
  const timer = useRef<number>(0)
  const root = useRef<HTMLDivElement>(null)
  // opened from a product: its drops land on the first photo, once
  const [drip, setDrip] = useState(() => (reduce ? undefined : PRODUCTS.find((x) => x.id === init.product)))

  const go = useCallback(
    (next: Stage, d = 1) => {
      window.clearTimeout(timer.current)
      setDrip(undefined)
      setDir(d)
      setStage(next)
      // v3: each screen starts at the top, so a long answer list never leaves the next one half-scrolled
      const el = root.current
      if (isV3() && el && el.scrollTop > 0) el.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    },
    [reduce],
  )

  // body lock, focus in, focus back out
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    root.current?.focus()
    return () => {
      document.body.style.overflow = ''
      window.clearTimeout(timer.current)
      prev?.focus?.()
    }
  }, [])

  // building → results; the hero orbit and the day section follow the consult's answer
  const { setPicked, setConcern } = useStore()
  useEffect(() => {
    if (stage !== 'building') return
    saveAnswers(answers)
    if (answers.concern) {
      setPicked(answers.concern)
      setConcern(answers.concern)
    }
    timer.current = window.setTimeout(() => go('results'), reduce ? 250 : 2100)
    return () => window.clearTimeout(timer.current)
  }, [stage, answers, reduce, go, setPicked, setConcern])

  const qIndex = typeof stage === 'number' ? stage : -1
  const q = qIndex >= 0 ? QUESTIONS[qIndex] : null

  const advance = useCallback(
    (from: number) => {
      if (from < QUESTIONS.length - 1) go(from + 1)
      else go('building')
    },
    [go],
  )

  const pick = (id: QuestionId, v: string) => {
    setAnswers((a) => ({ ...a, [id]: v }))
    window.clearTimeout(timer.current)
    const from = qIndex
    // v3: a short beat to see the ring fill, then straight on
    timer.current = window.setTimeout(() => advance(from), reduce ? 120 : isV3() ? 180 : 460)
  }

  // keyboard: Esc closes, digits answer, Enter continues
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return closeConsult()
      if (!q) return
      const n = Number(e.key)
      if (n >= 1 && n <= q.options.length && !e.metaKey && !e.ctrlKey) pick(q.id, q.options[n - 1].value)
      if (e.key === 'Enter' && answers[q.id] && (e.target as HTMLElement).getAttribute('role') !== 'radio') advance(qIndex)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  const v3 = isV3()
  const progress = (i: number) => (stage === 'building' || stage === 'results' ? 1 : i < qIndex ? 1 : i === qIndex ? (answers[QUESTIONS[i].id] ? 1 : 0.42) : 0)

  return (
    <motion.div
      ref={root}
      className="cs"
      role="dialog"
      aria-modal="true"
      aria-label="Skin Consult: find your routine"
      tabIndex={-1}
      initial={{ clipPath: 'inset(100% 0% 0% 0% round 40px)' }}
      animate={{ clipPath: 'inset(0% 0% 0% 0% round 0px)' }}
      exit={{ clipPath: 'inset(0% 0% 100% 0% round 40px)' }}
      transition={{ duration: reduce ? 0 : 0.75, ease: EASE }}
    >
      <header className="cs-top">
        <Lockup size={26} />
        <div className="cs-progress" aria-hidden={stage === 'results'}>
          <div className="cs-bars">
            {QUESTIONS.map((x, i) => (
              <span key={x.id} className={`cs-bar step-${x.step}`}>
                <motion.i initial={false} animate={{ scaleX: progress(i) }} transition={{ duration: v3 ? 0.5 : 0.7, ease: EASE }} />
              </span>
            ))}
          </div>
          <p className="mono cs-count" aria-live="polite">
            {q ? (
              <>
                <span className="cs-roll">
                  <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                    <motion.span key={qIndex} custom={dir} initial={{ y: dir * 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: dir * -14, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                      {String(qIndex + 1).padStart(2, '0')}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span>&nbsp;/&nbsp;{String(QUESTIONS.length).padStart(2, '0')}</span>
              </>
            ) : stage === 'building' ? (
              'Building'
            ) : (
              'Your routine'
            )}
          </p>
        </div>
        <button className="cs-close" onClick={closeConsult} aria-label="Close the consult">
          <Close />
        </button>
      </header>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        {q && (
          <motion.div
            key="q"
            className="cs-q"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={v3 ? { opacity: 0, y: -12, transition: { duration: 0.3, ease: EASE_IN } } : { opacity: 0, transition: { duration: 0.25 } }}
          >
            <Visual index={qIndex} dir={dir} drip={qIndex === 0 ? drip : undefined} />
            <div className="cs-q-main">
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <QuestionView
                  key={q.id}
                  index={qIndex}
                  dir={dir}
                  answers={answers}
                  onPick={pick}
                />
              </AnimatePresence>
              <footer className="cs-foot">
                {qIndex > 0 ? (
                  <button className="cs-back" onClick={() => go(qIndex - 1, -1)}>
                    <Back /> Back
                  </button>
                ) : (
                  <span className="cs-hint mono">Press 1–{q.options.length} to answer</span>
                )}
                <AnswerRail answers={answers} current={qIndex} onJump={(i) => go(i, i < qIndex ? -1 : 1)} />
                <AnimatePresence>
                  {answers[q.id] && (
                    <motion.button
                      className="btn cs-next"
                      onClick={() => advance(qIndex)}
                      initial={{ opacity: 0, x: v3 ? 8 : 12 }}
                      // v3: a beat late, so it doesn't flash in and out while a pick carries straight on
                      animate={{ opacity: 1, x: 0, transition: { duration: 0.3, delay: v3 ? 0.2 : 0, ease: EASE } }}
                      exit={{ opacity: 0, x: v3 ? 8 : 12 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      whileTap={v3 ? { scale: 0.98, transition: { duration: 0.1 } } : undefined}
                    >
                      {qIndex === QUESTIONS.length - 1 ? 'See my routine' : 'Continue'}
                      <span className="btn-dot">
                        <Arrow />
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </footer>
            </div>
          </motion.div>
        )}
        {stage === 'building' && isComplete(answers) && <Building key="b" answers={answers} />}
        {stage === 'results' && isComplete(answers) && (
          <Results key="r" answers={answers} onEdit={(i) => go(i, -1)} onRetake={() => { setAnswers({}); go(0, -1) }} />
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/* ───────────── question screen ───────────── */

function Visual({ index, dir, drip }: { index: number; dir: number; drip?: Product }) {
  const q = QUESTIONS[index]
  const v3 = isV3()
  // v3: the other photos wait until the one on screen has loaded, so they never slow the first photo down;
  // then they load one at a time, the next question's first
  const [shown, setShown] = useState(false)
  const [warmed, setWarmed] = useState(0)
  const ahead = [...QUESTIONS.slice(index + 1), ...QUESTIONS.slice(0, index).reverse()]
  return (
    <div className={`cs-visual step-${q.step}`}>
      <AnimatePresence initial={false}>
        <motion.div
          key={q.id}
          className="cs-visual-img"
          // v3: the next photo wipes in from the side the step comes from (below going on, above going back)
          initial={{ clipPath: v3 && dir < 0 ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ opacity: 0, transition: { delay: v3 ? 0.55 : 0.8, duration: 0.01 } }}
          transition={v3 ? { duration: 0.5, delay: 0.02, ease: EASE } : { duration: 0.9, ease: EASE }}
        >
          <motion.div
            className="cs-visual-zoom"
            initial={{ scale: v3 ? 1.06 : 1.18 }}
            animate={{ scale: 1 }}
            transition={{ duration: v3 ? 0.65 : 1.4, ease: EASE }}
          >
            <Img k={q.img} sizes="(max-width: 900px) 100vw, 42vw" alt={q.imgAlt} priority={v3 || index === 0} onLoad={v3 ? () => setShown(true) : undefined} />
          </motion.div>
        </motion.div>
      </AnimatePresence>
      {/* v3: the other questions' photos load in the background, so each one is ready when its wipe starts */}
      {v3 && shown && (
        <div hidden>
          {ahead.slice(0, warmed + 1).map((x, i) => (
            <Img
              key={x.id}
              k={x.img}
              sizes="(max-width: 900px) 100vw, 42vw"
              alt=""
              loading="eager"
              fetchPriority="low"
              onLoad={() => setWarmed((n) => Math.max(n, i + 1))}
            />
          ))}
        </div>
      )}
      <AnimatePresence>{drip && <SkinDrops key={drip.id} p={drip} />}</AnimatePresence>
      {/* v3 (consult3.css): the photo carries no numeral; the question says which step it is */}
      {!isV3() && (
        <div className="cs-visual-cap">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p key={q.id} className="serif cs-visual-n" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.7, ease: EASE }}>
              0{index + 1}
            </motion.p>
          </AnimatePresence>
          <p className="mono">{q.eyebrow}</p>
        </div>
      )}
    </div>
  )
}

function QuestionView({ index, dir, answers, onPick }: { index: number; dir: number; answers: Answers; onPick: (id: QuestionId, v: string) => void }) {
  const q = QUESTIONS[index]
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const value = answers[q.id]
  const suggested = q.id === 'concern' && answers.feel ? SUGGEST[answers.feel] : null
  const fromHero = q.id === 'concern' && value && !answers.feel
  const sel = Math.max(0, q.options.findIndex((o) => o.value === value))
  const v3 = isV3()
  // a question on its way out takes no more picks: a fast second click can't answer (and skip) the next one
  const present = useIsPresent()
  // the answer chosen on this visit gets a brief acknowledgement (v3); one already chosen before doesn't replay it
  const [arrived] = useState(value)

  useEffect(() => {
    // put keyboard focus on the current answer (or the first) as each question arrives
    const t = window.setTimeout(() => refs.current[sel]?.focus({ preventScroll: true }), 420)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id])

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    refs.current[(i + d + q.options.length) % q.options.length]?.focus()
  }

  return (
    <motion.div
      className={`cs-question step-${q.step}`}
      custom={dir}
      variants={
        v3
          ? {
              // v3: the question leaves quickly upwards and the next rises in (reversed going back)
              enter: (d: number) => ({ opacity: 0, y: d * 20 }),
              center: { opacity: 1, y: 0 },
              exit: (d: number) => ({ opacity: 0, y: d * -12, transition: { duration: 0.16, ease: EASE_IN } }),
            }
          : {
              enter: (d: number) => ({ opacity: 0, y: d * 40, filter: 'blur(6px)' }),
              center: { opacity: 1, y: 0, filter: 'blur(0px)' },
              exit: (d: number) => ({ opacity: 0, y: d * -40, filter: 'blur(6px)' }),
            }
      }
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: v3 ? 0.34 : 0.5, ease: EASE }}
      style={present ? undefined : { pointerEvents: 'none' }}
    >
      <p className="mono cs-eyebrow">
        {!isV3() && <span className="cs-step-dot" />} Question {index + 1} of {QUESTIONS.length} · {q.eyebrow}
      </p>
      <h2 className="serif cs-title" id={`cs-title-${q.id}`}>
        {q.title.split(' ').map((w, i) => (
          <span key={i}>
            <span className="cs-word">
              <motion.span
                initial={{ y: v3 && dir < 0 ? '-110%' : '110%' }}
                animate={{ y: 0 }}
                transition={v3 ? { delay: 0.02 + i * 0.02, duration: 0.36, ease: EASE } : { delay: 0.08 + i * 0.045, duration: 0.7, ease: EASE }}
              >
                {w}
              </motion.span>
            </span>{' '}
          </span>
        ))}
      </h2>
      <div className={`cs-options n${q.options.length}`} role="radiogroup" aria-labelledby={`cs-title-${q.id}`}>
        {q.options.map((o, i) => {
          const on = o.value === value
          return (
            <motion.button
              key={o.value}
              ref={(el) => {
                refs.current[i] = el
              }}
              role="radio"
              aria-checked={on}
              tabIndex={i === sel ? 0 : -1}
              className={on && value !== arrived ? 'cs-opt is-new' : 'cs-opt'}
              onClick={() => present && onPick(q.id, o.value)}
              onKeyDown={(e) => onKey(e, i)}
              initial={{ opacity: 0, y: v3 ? dir * 10 : 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={v3 ? { delay: 0.04 + i * 0.02, duration: 0.3, ease: EASE } : { delay: 0.25 + i * 0.05, duration: 0.55, ease: EASE }}
              // v3 rows answer with the ring and a tint (consult3.css), not by shrinking
              whileTap={v3 ? undefined : { scale: 0.98 }}
            >
              <span className="mono cs-opt-k" aria-hidden>
                {i + 1}
              </span>
              <span className="cs-opt-text">
                <span className="cs-opt-label">{o.label}</span>
                <span className="cs-opt-sub">{o.sub}</span>
              </span>
              {(o.value === suggested || (fromHero && on)) && (
                <span className="mono cs-opt-tag">{fromHero ? 'Your pick' : 'Fits your answer'}</span>
              )}
              <span className="cs-check" aria-hidden>
                <svg viewBox="0 0 20 20">
                  <motion.path
                    d="M5.5 10.5l3 3 6-7"
                    initial={false}
                    animate={{ pathLength: on ? 1 : 0 }}
                    // v3: the tick draws as the ring finishes filling
                    transition={v3 ? { duration: 0.2, delay: on ? 0.06 : 0, ease: EASE } : { duration: 0.35, ease: EASE }}
                  />
                </svg>
              </span>
            </motion.button>
          )
        })}
      </div>
    </motion.div>
  )
}

function AnswerRail({ answers, current, onJump }: { answers: Answers; current: number; onJump: (i: number) => void }) {
  return (
    <ul className="cs-rail" aria-label="Your answers">
      <AnimatePresence initial={false}>
        {QUESTIONS.map((q, i) =>
          answers[q.id] && i !== current ? (
            <motion.li key={q.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3, ease: EASE }}>
              <button className={`step-${q.step}`} onClick={() => onJump(i)} title={`Change: ${q.title}`}>
                <span className="mono">{q.short}</span> {label(q.id, answers[q.id])}
              </button>
            </motion.li>
          ) : null,
        )}
      </AnimatePresence>
    </ul>
  )
}

/* ───────────── building interstitial ───────────── */

function Building({ answers }: { answers: Required<Answers> }) {
  const part: Daypart = answers.time === 'pm' ? 'pm' : 'am'
  const steps = buildRoutine(answers.concern, part, fitFor(answers))
  // v3: the steps settle into the ruled list one by one, then the heading; the whole screen lifts away into the result
  const v3 = isV3()
  const row = (i: number) => 0.15 + i * 0.12
  return (
    <motion.div
      className="cs-build"
      initial={{ opacity: 0 }}
      animate={v3 ? { opacity: 1, transition: { duration: 0.4 } } : { opacity: 1 }}
      exit={v3 ? { opacity: 0, y: -12, transition: { duration: 0.35, ease: EASE_IN } } : { opacity: 0, y: -24, transition: { duration: 0.4 } }}
      role="status"
    >
      <p className="mono">Putting it in order</p>
      <div className="cs-stack">
        {steps.map((s, i) => (
          <motion.div
            key={s.step.id}
            className={`cs-stack-row step-${s.step.id}`}
            initial={v3 ? { opacity: 0, y: 8 } : { x: i % 2 ? 80 : -80, opacity: 0, rotate: i % 2 ? 3 : -3 }}
            animate={v3 ? { opacity: 1, y: 0 } : { x: 0, opacity: 1, rotate: 0 }}
            transition={v3 ? { delay: row(i), duration: 0.45, ease: EASE } : { delay: 0.15 + i * 0.22, duration: 0.7, ease: EASE }}
          >
            <span className="cs-stack-n">{s.step.n}</span>
            <span className="cs-stack-name">{s.step.name}</span>
            <motion.span
              className="cs-stack-prod"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={v3 ? { delay: row(i) + 0.15, duration: 0.4 } : { delay: 0.5 + i * 0.22 }}
            >
              {s.product ? s.product.short : 'Rests tonight'}
            </motion.span>
          </motion.div>
        ))}
      </div>
      <motion.h2
        className="serif"
        initial={v3 ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: row(steps.length) + 0.1, duration: 0.55, ease: EASE }}
      >
        Your {label('concern', answers.concern).toLowerCase()} routine, <em>in order.</em>
      </motion.h2>
    </motion.div>
  )
}

/* ───────────── results ───────────── */

function Results({ answers, onEdit, onRetake }: { answers: Required<Answers>; onEdit: (i: number) => void; onRetake: () => void }) {
  const { addRoutine, addProduct, setCartOpen, closeConsult, lines, setConcern, setHour } = useStore()
  const parts: Daypart[] = answers.time === 'both' ? ['am', 'pm'] : [answers.time]
  const [part, setPart] = useState<Daypart>(parts[0])
  const fit = fitFor(answers)
  const note = fitNote(answers)
  const steps = buildRoutine(answers.concern, part, fit)
  const sum = routineSummary(answers.concern, answers.time, fit)
  // v3 shows a quieter result (result3.css): no eyebrow, answers line, fit note or icons, one line per product
  const v3 = document.documentElement.classList.contains('v3')
  // the v3 page has no box section, so its refill set-up lives here: the box comes back every 8 weeks
  const refill = v3 ? { weeks: 8 } : {}
  const key = routineKey(answers.concern, answers.time, { fit, ...refill })
  const inCart = lines.some((l) => l.key === key)
  const concernName = CONCERNS.find((c) => c.id === answers.concern)!.name

  const viewCart = () => {
    closeConsult()
    window.setTimeout(() => setCartOpen(true), 380)
  }
  const seeDay = () => {
    setConcern(answers.concern)
    setHour(part === 'pm' ? 21.5 : 8)
    closeConsult()
    goTo('routine')
  }

  return (
    <motion.div className="cs-res" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div className="cs-res-head">
        <div>
          {!v3 && (
            <motion.p className="mono cs-eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}>
              Your routine · {PLAN_LABEL[answers.time]}
            </motion.p>
          )}
          <h2 className="serif cs-res-title">
            <span className="cs-line">
              <motion.span initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.12, duration: 0.8, ease: EASE }}>
                {concernName} first.
              </motion.span>
            </span>
            <span className="cs-line">
              <motion.span initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.22, duration: 0.8, ease: EASE }}>
                <em>Everything in order.</em>
              </motion.span>
            </span>
          </h2>
          {!v3 && (
            <motion.ul className="cs-answers" aria-label="Your answers, select one to change it" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
              {QUESTIONS.map((q, i) => (
                <li key={q.id}>
                  <button className={`step-${q.step}`} onClick={() => onEdit(i)}>
                    <span className="mono">{q.short}</span> {label(q.id, answers[q.id])}
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
          {note && !v3 && (
            <motion.p className="cs-fit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}>
              {note}
            </motion.p>
          )}
        </div>

        {parts.length > 1 && (
          <LayoutGroup id="cs-day">
            <div className="cs-day" role="tablist" aria-label="Time of day">
              {parts.map((p) => (
                <button key={p} role="tab" aria-selected={part === p} onClick={() => setPart(p)}>
                  {part === p && <motion.span layoutId="cs-day-pill" className="cs-day-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="cs-day-in">
                    {v3 ? (p === 'am' ? 'Morning' : 'Night') : <>{p === 'am' ? <Sun /> : <Moon />} {p === 'am' ? 'Morning · 4 steps' : 'Night · 3 steps'}</>}
                  </span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        )}
      </div>

      <ol className="cs-steps">
        {steps.map((s, i) => (
          <li key={s.step.id} className={`cs-step step-${s.step.id}${s.product ? '' : ' is-rest'}`}>
            <motion.div
              className={v3 ? 'cs-step-in' : 'cs-step-in cs-glint'}
              style={{ transformOrigin: '0% 50%', ['--gd' as string]: `${1.25 + i * 0.16}s` }}
              initial={{ opacity: 0, y: 60, rotateY: -62, transformPerspective: 1200 }}
              animate={{ opacity: 1, y: 0, rotateY: 0 }}
              transition={{ delay: 0.3 + i * 0.16, duration: 1.05, ease: EASE }}
            >
              <p className="cs-step-head">
                {!v3 && <span className="cs-step-n">{s.step.n}</span>}
                <span>{s.step.name}</span>
              </p>
              <AnimatePresence mode="popLayout" initial={false}>
                {s.product ? (
                  <StepProduct key={s.product.id + part} p={s.product} part={part} answers={answers} delay={0.55 + i * 0.16} quiet={v3} onAdd={() => addProduct(s.product!.id)} />
                ) : (
                  <motion.div key={'rest' + part} className="cs-rest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {!v3 && <Moon size={22} />}
                    <p className="serif">Sunscreen rests tonight.</p>
                    {!v3 && <p className="muted">{answers.time === 'pm' ? 'Not in a night box, but daytime skin still needs SPF.' : 'Back every morning, last step.'}</p>}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </li>
        ))}
      </ol>

      <motion.div className="cs-sum" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7, duration: 0.7, ease: EASE }}>
        <div className="cs-sum-text">
          {v3 ? (
            <p>
              Routine box <b><Count to={sum.box} delay={1.1} /></b>
            </p>
          ) : (
            <>
              <p>
                {sum.count} Skinorder products · <s><Count to={sum.total} /></s>
              </p>
              <p>
                Skinorder routine box <b><Count to={sum.box} delay={1.1} /></b> <span className="muted">(demo, 10% off{refill.weeks ? ', refills every 8 weeks' : ''})</span>
              </p>
            </>
          )}
        </div>
        <div className="cs-sum-actions">
          <button className="btn-ghost" onClick={onRetake}>
            Start over
          </button>
          <button className="btn-ghost" onClick={seeDay}>
            See it through the day
          </button>
          {inCart ? (
            <button className="btn cs-add is-in" onClick={viewCart}>
              In your cart · View
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
          ) : (
            <button className="btn cs-add" onClick={() => addRoutine(answers.concern, answers.time, { fit, ...refill })}>
              {refill.weeks ? 'Set up refills' : 'Add my routine'}
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
          )}
        </div>
      </motion.div>

      <div className="cs-sum-more">
        <button className="btn-ghost" onClick={onRetake}>
          Start over
        </button>
        <button className="btn-ghost" onClick={seeDay}>
          See it through the day
        </button>
      </div>

      <p className="cs-note muted">
        {v3 ? 'General guidance, not a diagnosis.' : 'General guidance for a demo store, not a diagnosis. If your skin often reacts, check with a dermatologist before starting a new active.'}{' '}
        <a
          href="#help"
          onClick={(e) => {
            e.preventDefault()
            closeConsult()
            goTo('help')
          }}
        >
          Still unsure? Ask the Skinorder team.
        </a>
      </p>
    </motion.div>
  )
}

function StepProduct({ p, part, answers, delay, quiet = false, onAdd }: { p: Product; part: Daypart; answers: Required<Answers>; delay: number; quiet?: boolean; onAdd: () => void }) {
  const [added, setAdded] = useState(false)
  const reduce = useReducedMotion()
  // quiet (v3): one description per product; the only usage note kept is the treat step's (e.g. "Ease in over the first week")
  const tip = quiet ? (p.step === 'treat' ? tipFor(p, answers) : null) : tipFor(p, answers)
  const name = <p className="cs-prod-name">{p.name}</p>
  const meta = (
    <p className="cs-prod-meta">
      {p.size} · {money(p.price)}
    </p>
  )
  return (
    <motion.div className="cs-prod" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
      <div className="cs-prod-img">
        {!reduce && !quiet && (
          <>
            <motion.span className="cs-halo" aria-hidden="true" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 0], scale: [0.4, 1.05, 1.45] }} transition={{ delay: delay + 0.35, duration: 1.5, ease: EASE }} />
            {SPARK.map((a, k) => (
              <motion.i
                key={k}
                className="cs-spark"
                aria-hidden="true"
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                animate={{ x: Math.cos(a) * 86, y: Math.sin(a) * 70, opacity: [0, 1, 0], scale: [0.4, 1, 0.5] }}
                transition={{ delay: delay + 0.45 + k * 0.02, duration: 1.2, ease: EASE }}
              />
            ))}
          </>
        )}
        <motion.div
          initial={reduce ? { opacity: 0 } : { y: 50, opacity: 0, scale: 0.82, filter: 'blur(8px)' }}
          animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ delay, duration: 1.05, ease: EASE }}
        >
          <Img k={p.img} sizes="160px" alt={`${brandById(p.brand).name} ${p.name}`} />
        </motion.div>
      </div>
      {quiet ? (
        <>
          {name}
          <p className="cs-prod-why">{p.desc}</p>
          {tip && <p className="cs-prod-tip">{tip}</p>}
          {meta}
        </>
      ) : (
        <>
          <p className="mono cs-prod-brand">{brandById(p.brand).name}</p>
          {name}
          {meta}
          <p className="cs-prod-why">{whyFor(p, answers, part)}</p>
          {tip && <p className="cs-prod-tip">{tip}</p>}
        </>
      )}
      <button
        className="cs-prod-add"
        onClick={() => {
          onAdd()
          setAdded(true)
        }}
        aria-label={`Add ${p.name} on its own`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(added)} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.2 }}>
            {added ? 'Added' : 'Add just this'}
          </motion.span>
        </AnimatePresence>
      </button>
    </motion.div>
  )
}

/* ───────────── wow: drops on skin, sparks, count-up ───────────── */

const SPARK = [-2.6, -1.9, -1.2, -0.5, 0.3, 2.9].map((a) => a)

/** A price that counts up to its value as the results arrive. */
function Count({ to, delay = 0.9 }: { to: number; delay?: number }) {
  const reduce = useReducedMotion()
  const [v, setV] = useState(reduce ? to : 0)
  useEffect(() => {
    if (reduce) return setV(to)
    const c = animate(0, to, { duration: 1.4, delay, ease: EASE, onUpdate: setV, onComplete: () => setV(to) })
    return () => c.stop()
  }, [to, delay, reduce])
  return <>{money(Math.round(v * 100) / 100)}</>
}

// where the drops land on the first photo (% of the panel) and when each one starts to form (s)
const DRIP = [
  { x: 33, y: 50, at: 0.75 },
  { x: 47, y: 61, at: 2.15 },
  { x: 25, y: 66, at: 3.55 },
]
const TIP = 30
const WAIT = 1.05 // the photo finishes opening first

/** The product hovers over the face, tips, and lets three drops fall; each lands as a dewy sheen. */
function SkinDrops({ p }: { p: Product }) {
  const id = useId()
  const T = 5.1
  const t = [0, 0.7, 1.6, 2.1, 3.0, 3.5, 4.4, 5.1].map((x) => x / T)
  return (
    <motion.div className="cs-drip" aria-hidden="true" exit={{ opacity: 0, transition: { duration: 0.3 } }}>
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <radialGradient id={id} cx="38%" cy="62%" r="70%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.4" />
            <stop offset="1" stopColor="#d9e9ff" stopOpacity="0.7" />
          </radialGradient>
        </defs>
      </svg>
      <motion.div
        className="cs-drip-bottle"
        initial={{ left: `${DRIP[0].x}%`, top: '-40%' }}
        animate={{
          left: [0, 0, 0, 1, 1, 2, 2, 2].map((k) => `${DRIP[k].x}%`),
          top: ['-40%', '4%', '4%', '4%', '4%', '4%', '4%', '-40%'],
        }}
        transition={{ delay: WAIT, duration: T, times: t, ease: EASE }}
      >
        <Img k={p.img} sizes="120px" alt="" />
      </motion.div>
      {DRIP.map((d, i) => (
        <Fragment key={i}>
          <motion.span
            className="cs-drop"
            style={{ left: `${d.x}%` }}
            initial={{ top: `${TIP}%`, opacity: 0, scaleX: 0, scaleY: 0 }}
            animate={{ top: [`${TIP}%`, `${TIP}%`, `${d.y}%`, `${d.y}%`], scaleX: [0, 1, 0.82, 2.4], scaleY: [0, 1, 1.3, 0.15], opacity: [0, 1, 1, 0] }}
            transition={{ delay: WAIT + d.at, duration: 0.88, times: [0, 0.28, 0.9, 1], ease: ['easeOut', 'easeIn', 'easeOut'] }}
          >
            <svg viewBox="0 0 20 28">
              <path d="M10 0C10 0 19 12 19 18.5A9 9 0 0 1 1 18.5C1 12 10 0 10 0Z" fill={`url(#${CSS.escape(id)})`} stroke="rgba(255,255,255,.95)" strokeWidth=".8" />
              <ellipse cx="6.6" cy="18.5" rx="2" ry="3.3" fill="#fff" opacity=".9" />
            </svg>
          </motion.span>
          <motion.span
            className="cs-splat"
            style={{ left: `${d.x}%`, top: `calc(${d.y}% + 22px)` }}
            initial={{ opacity: 0, scale: 0.2 }}
            animate={{ opacity: [0, 0.95, 0.6, 0], scale: [0.2, 1.3, 1.7, 2] }}
            transition={{ delay: WAIT + d.at + 0.8, duration: 3.4, times: [0, 0.1, 0.55, 1], ease: EASE }}
          />
          <motion.span
            className="cs-ring"
            style={{ left: `${d.x}%`, top: `calc(${d.y}% + 22px)` }}
            initial={{ opacity: 0, scale: 0.2 }}
            animate={{ opacity: [0, 0.9, 0], scale: [0.2, 1.4, 2.8] }}
            transition={{ delay: WAIT + d.at + 0.8, duration: 1.2, ease: EASE }}
          />
        </Fragment>
      ))}
      <span className="cs-dew" style={{ animationDelay: `${WAIT + 4.5}s` }} />
    </motion.div>
  )
}
