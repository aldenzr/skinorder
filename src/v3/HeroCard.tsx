import { useEffect, useRef } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { CONCERNS, buildRoutine, money, routineSummary, type ConcernId } from '../data/catalog'
import { Img } from '../lib/Img'
import { HeroSpin, SPIN } from './HeroSpin'
import { GLYPHS, WordGlyph } from './HeroWord'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'
import { SCROLL_SPRING } from '../lib/motion'
import { mergeEase, useGlyphMerge, useWordMerge } from './heroMerge'
import './hero.css'

/* ── Hero: the campaign ───────────────────────────────────
   After Sincère's beauty campaign: the brand's name set huge and pale across the page,
   one portrait in the middle standing in front of it, and small, useful pieces of
   information placed around her. She holds a Skinorder product up by her face; a card beside her names the routine
   and turns its Treat product in 3D (a Blender turntable of the real packaging). Her hand holds the Brightening Serum; the photograph is still.
   Three depths (the name, her, the card) answer the pointer and the scroll at
   different rates, so the page reads as layers in space. */

const CYCLE = 5200

// pointer position over the hero, -1..1 on each axis, eased; still on touch screens and for reduced motion
function usePointer(reduce: boolean | null) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 60, damping: 20, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 60, damping: 20, mass: 0.6 })
  useEffect(() => {
    if (reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const on = (e: PointerEvent) => {
      x.set((e.clientX / innerWidth) * 2 - 1)
      y.set((e.clientY / innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', on, { passive: true })
    return () => window.removeEventListener('pointermove', on)
  }, [reduce, x, y])
  return { x: sx, y: sy }
}

export function HeroCard() {
  const { picked, openConsult } = useStore()
  const reduce = useReducedMotion()
  // after the opening sequence, everything but her waits for the hand-over, then comes in
  // until a concern is picked the card opens on dullness, whose Treat is the Brightening Serum in her hand
  const show: ConcernId = picked ?? 'dullness'
  const idx = CONCERNS.findIndex((c) => c.id === show)
  const name = CONCERNS[idx].name
  const routine = buildRoutine(show, 'am')
  const steps = routine.filter((st) => st.product)
  const sum = routineSummary(show, 'am')
  const pickedName = picked ? CONCERNS.find((c) => c.id === picked)!.name : null
  // the card shows the routine's Treat product; it turns in 3D where its turntable frames exist
  const treat = steps.find((st) => st.step.id === 'treat')!.product!
  const spun = treat.id in SPIN


  /* depth: the name sits furthest back, she is in the middle, the card is nearest */
  const p = usePointer(reduce)
  const herX = useTransform(p.x, (n) => n * 7)
  const cardX = useTransform(p.x, (n) => n * 18)
  const cardY = useTransform(p.y, (n) => n * 12)
  const cardRY = useTransform(p.x, (n) => n * 7)
  const cardRX = useTransform(p.y, (n) => n * -6)

  const sec = useRef<HTMLElement>(null)
  const { scrollYProgress: raw } = useScroll({ target: sec, offset: ['start start', 'end start'] })
  // the parallax glides with the page instead of stepping with each wheel notch
  const s = useSpring(raw, SCROLL_SPRING)
  const still = reduce ? 0 : 1
  // the name rises toward the bar's wordmark as the page scrolls (heroMerge.ts); its pointer
  // depth eases off on the way
  const merge = useWordMerge(sec, reduce)
  const wordX = useTransform([p.x, merge.progress], ([n, q]: number[]) => n * -16 * (1 - mergeEase(q)))
  const wordY = useTransform([p.y, merge.progress], ([n, q]: number[]) => n * -8 * (1 - mergeEase(q)))
  const wordFade = merge.fade
  const herSY = useTransform(s, [0, 1], ['0%', `${10 * still}%`])
  const herScale = useTransform(s, [0, 1], [1, 1 + 0.05 * still])
  const cardSY = useTransform(s, [0, 1], ['0%', `${-60 * still}%`])
  const infoSY = useTransform(s, [0, 1], ['0%', `${-22 * still}%`])
  // a function, not a range: keeps this off the browser's scroll timeline, which mis-reads the hero's offset
  const fade = useTransform(s, (v) => (reduce ? 1 : Math.max(0, 1 - v * 2)))

  const come = (d: number, y = 16) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.35 + d, duration: 1, ease: EASE },
        }

  const swap = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.4, ease: EASE } }

  return (
    <section ref={sec} className="hz" id="top" aria-labelledby="hx-title" style={{ ['--cycle' as string]: `${CYCLE}ms` }}>
      {/* the name, set huge across the page behind her. It is drawn in two windows on the screen
          that meet at the bar's lower edge: below it, behind her as always; inside the bar, above
          the bar, so on its way into the bar's wordmark it is never veiled by the bar (heroMerge.ts).
          The windows never overlap, so the name is only ever seen once */}
      {(['below', 'bar'] as const).map((layer) => (
        <div key={layer} className={`hz-wl hz-wl-${layer}` + (reduce ? ' is-still' : '')} aria-hidden>
          <motion.div className="hz-word" style={{ x: wordX, y: wordY }}>
            <motion.div className="hz-word-in" style={{ opacity: wordFade }}>
              {/* the approved wordmark, one letter per glyph (HeroWord.tsx) */}
              {GLYPHS.map((g, i) => [
                // phones set the name on two lines: skin / order (the break falls after the joined i–n)
                i === 3 && <i className="hz-br" key="br" />,
                <MergeChar key={i} i={i} merge={merge} reduce={reduce}>
                  <motion.span
                    initial={reduce ? false : { y: '62%', opacity: 0, filter: 'blur(8px)' }}
                    // the blur is cleared once the letter is in, so it is not redrawn through a filter while it merges
                    animate={{ y: '0%', opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
                    transition={{ delay: 0.15 + Math.abs(i - 3.5) * 0.06, duration: 1.4, ease: EASE }}
                  >
                    <WordGlyph g={g} />
                  </motion.span>
                </MergeChar>,
              ])}
            </motion.div>
          </motion.div>
        </div>
      ))}

      {/* her, in the middle, in front of the name */}
      <motion.div className="hz-stage" style={{ x: herX }}>
        <motion.div className="hz-her" style={{ y: herSY, scale: herScale }}>
          <motion.div
            className="hm-photo"
            initial={reduce ? false : { opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, ease: EASE }}
          >
            <Img k="f/hero-after-thumb2" sizes="(max-width: 800px) 207vw, (max-width: 1100px) and (orientation: portrait) 160vw, max(100vw, 178svh)" alt="A woman holding Skinorder Brightening Serum up beside her face" priority />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* bottom right: the product card, the routine under it */}
      <motion.div className="hz-card-wrap" style={{ x: cardX, y: cardY }}>
        <motion.div className="hz-card-pos" style={{ y: cardSY, opacity: fade }}>
          <motion.aside
            className="hz-card"
            aria-live="polite"
            style={{ rotateX: cardRX, rotateY: cardRY, transformPerspective: 900 }}
            initial={reduce ? false : { opacity: 0, rotateY: -24, x: 40 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            transition={{ delay: 0.6, duration: 1.3, ease: EASE }}
          >
            {/* the routine's Treat product, turning: the one step that changes with the concern */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={show} className="hz-card-st" {...swap}>
                {spun ? (
                  <HeroSpin id={treat.id} alt={`Skinorder ${treat.name}`} reduce={reduce} />
                ) : (
                  <div className="hz-spin is-still">
                    <Img k={treat.img} sizes="120px" alt={`Skinorder ${treat.name}`} />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            <div className="hz-card-t">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={show} {...swap}>
                  <span className="hz-card-n">Your {name.toLowerCase()} routine</span>
                  <span className="hz-card-p">
                    {steps.length} steps · {money(sum.total)}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.aside>
        </motion.div>
      </motion.div>

      {/* bottom left: what we do, the way in */}
      <motion.div className="hz-lead" style={{ y: infoSY, opacity: fade }}>
        <h1 id="hx-title" className="hz-h1" aria-label="Your skin. Your routine.">
          {[<>Your skin.</>, <>Your <em className="hx-em">routine.</em></>].map((l, i) => (
            <span className="o-line" key={i}>
              <motion.span
                initial={reduce ? false : { y: '105%', opacity: 0, filter: 'blur(8px)' }}
                animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                transition={{ delay: 0.5 + i * 0.1, duration: 1.1, ease: EASE }}
              >
                {l}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.div className="hz-sub" aria-live="polite" {...come(0.4)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={picked ?? 'none'} {...swap}>
              {picked
                ? `Your ${pickedName!.toLowerCase()} morning, in ${steps.length} steps from our own line.`
                : 'Tell us your skin concerns. We match the right Skinorder products and set them out in the order you apply them.'}
            </motion.p>
          </AnimatePresence>
        </motion.div>
        <motion.button type="button" className="hz-cta" onClick={() => openConsult()} {...come(0.5, 10)}>
          Find your routine
          <span className="hz-cta-ar" aria-hidden>
            →
          </span>
        </motion.button>
      </motion.div>

    </section>
  )
}

/** one letter's box of the hero name: carries the letter's part of the merge into the bar */
function MergeChar({
  i,
  merge,
  reduce,
  children,
}: {
  i: number
  merge: ReturnType<typeof useWordMerge>
  reduce: boolean | null
  children: React.ReactNode
}) {
  const t = useGlyphMerge(i, merge, reduce)
  return (
    <motion.span className="hz-ch" style={{ x: t.x, y: t.y, scale: t.scale, transformOrigin: '0 0' }}>
      {children}
    </motion.span>
  )
}
