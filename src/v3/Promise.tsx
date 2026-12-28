import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Img } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { Say } from './Sections3'

/* ── From the counter · "Four" ───────────────────────────────
   One word from the quote, set large. A portrait plate cuts into it: where the
   letters cross the photograph they turn white (a second copy of the word, clipped
   to the plate). Each letter of "four" carries one promise.
   Desktop: one full-screen composition (quote top left, plate centre right, the word
   low left crossing into the plate, the promises bottom right).
   Phones: plate, then the word crossing its lower edge, then the promises. */

const PROMISES: { letter: string; title: string }[] = [
  { letter: 'F', title: 'Our own line, start to finish' },
  { letter: 'O', title: 'One job per step' },
  { letter: 'U', title: 'Sent in the order you use it' },
  { letter: 'R', title: 'Advice, not diagnosis' },
]

const fadeIn = (delay: number): Variants => ({
  off: { opacity: 0 },
  on: { opacity: 1, transition: { duration: 1.2, delay, ease: EASE } },
})
const PLATE: Variants = {
  off: { clipPath: 'inset(100% 0% 0% 0%)' },
  on: { clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: 1.4, delay: 0.2, ease: EASE } },
}
const PHOTO: Variants = {
  off: { scale: 1.14 },
  on: { scale: 1, transition: { duration: 2.4, delay: 0.2, ease: EASE } },
}
const ROW = (i: number): Variants => ({
  off: { opacity: 0, y: 22 },
  on: { opacity: 1, y: 0, transition: { duration: 1, delay: 0.6 + i * 0.09, ease: EASE } },
})

export function OurPromise() {
  const still = !!useReducedMotion()

  return (
    <section className="o-sec o4" id="counter" aria-labelledby="o4-title">
      {/* the column triggers the reveal; its children follow by variant. (A clipped child has
          no visible area, so it can't be its own in-view trigger.) */}
      <motion.div
        className="o4-in"
        initial={still ? false : 'off'}
        whileInView="on"
        viewport={{ once: true, amount: 0.3 }}
      >
        <div className="o4-head">
          <Say id="o4-title" className="o4-q">
            “Not more products. The right four, in the right order.”
          </Say>
        </div>

        <div className="o4-stage" aria-hidden>
          <motion.p className="o4-word" variants={fadeIn(0.1)}>
            <span>four</span>
          </motion.p>
          <motion.div className="o4-plate" variants={PLATE}>
            <motion.div className="o4-photo" variants={PHOTO}>
              <Img k="s/d-profile" sizes="(max-width: 760px) 80vw, 48vw" alt="" />
            </motion.div>
          </motion.div>
          <motion.p className="o4-word is-on" variants={fadeIn(0.35)}>
            <span>four</span>
          </motion.p>
        </div>

        <ol className="o4-letters">
          {PROMISES.map((p, i) => (
            <motion.li key={p.letter} variants={ROW(i)}>
              <span className="o4-l">
                {p.letter} · {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{p.title}</h3>
            </motion.li>
          ))}
        </ol>
      </motion.div>
    </section>
  )
}
