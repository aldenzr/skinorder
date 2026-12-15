import { CONCERNS } from '../data/catalog'
import { Img } from '../lib/Img'
import { motion } from 'motion/react'
import { EASE, Reveal } from '../lib/Reveal'
import { Arrow } from '../components/icons'
import { useStore } from '../state/store'
import './Counter.css'

const NOTES = [
  { t: 'Change one thing at a time.', b: 'If something new goes wrong, you will know which product it was.' },
  { t: 'Patch-test anything new.', b: 'A small spot on the jaw for a few days, before it goes everywhere.' },
  { t: 'Give it a few weeks.', b: 'Skin is slow. Judge a routine by the month, not the morning.' },
]

/** 07 · From the counter: Noor Haddad, a fictional esthetician who frames the brand's advice. */
export function Counter() {
  const { openConsult } = useStore()
  return (
    <section id="about" className="sec ct" aria-labelledby="ct-title">
      <div className="wrap ct-grid">
        <div className="ct-text">
          <Reveal y={10}>
            <p className="mono sh-k">
              <span>07</span>From the counter
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 id="ct-title" className="serif ct-quote">
              Hi, I'm Noor. <span>Most routines I see at the counter have</span> too many steps, <span>in</span> the wrong order.{' '}
              <span>So we kept</span> four, <em>and put them in line.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.2} className="ct-sign">
            <p className="ct-name">Noor Haddad</p>
            <p className="mono">Esthetician · fictional character for this concept</p>
          </Reveal>

          <ol className="ct-notes">
            {NOTES.map((n, i) => (
              <motion.li
                key={n.t}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.8, ease: EASE }}
              >
                <span className="mono">0{i + 1}</span>
                <h3>{n.t}</h3>
                <p>{n.b}</p>
              </motion.li>
            ))}
          </ol>

          <Reveal className="ct-ask" delay={0.15}>
            <p>Not sure where to start? Tell Noor what's bothering your skin.</p>
            <div className="ct-tags">
              {CONCERNS.map((c) => (
                <button key={c.id} className="chip" onClick={() => openConsult({ concern: c.id })}>
                  {c.name}
                </button>
              ))}
            </div>
            <button className="btn" onClick={() => openConsult()}>
              Ask the four questions
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
          </Reveal>
        </div>

        <Reveal className="ct-photo" y={40}>
          <div className="ct-photo-in">
            <Img k="s/portrait-2" sizes="(max-width: 900px) 92vw, 44vw" alt="Portrait of a woman with short dark hair and gold earrings, arms folded" />
          </div>
          <p className="mono ct-cap">Noor is fictional · Photo: McFollis, Unsplash</p>
        </Reveal>
      </div>
    </section>
  )
}
