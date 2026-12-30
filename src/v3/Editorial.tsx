import { motion } from 'motion/react'
import { Img } from '../lib/Img'
import { HEADING_IN } from '../lib/motion'

/* ── Section 3 · editorial ────────────────────────────────────
   After the CHARMÉ reference: a white band with the statement set from
   the container's centre line, then three equal portrait plates sharing
   the container's outer edges. Photos are Pexels (free licence) with the
   Skinorder renders composited in. No buttons; the heading arrives like every
   section heading (HEADING_IN), the rest stays still. */

const PLATES = [
  { k: 'e/ed-shoot-cleanser', alt: 'Skinorder Brightening Serum and Gel Cleanser on a sunlit ledge beside a clay vase' },
  { k: 'e/ed-shoot-linen', alt: 'A hand holding a jar of Skinorder Moisturising Cream' },
  { k: 'e/ed-shoot-exfoliant', alt: 'Skinorder Hydrating Serum, Brightening Serum and Gel Cream on a white plinth in a beam of light' },
]

export function Editorial() {
  return (
    <section className="ed" id="about" aria-labelledby="ed-h">
      <div className="ed-in">
        <div className="ed-top">
          <div className="ed-copy">
            <motion.h2 className="ed-h" id="ed-h" {...HEADING_IN}>
              <span>Calm skin,</span>
              <span>kept in order.</span>
            </motion.h2>
            <p className="ed-sub">
              <span className="ed-sub-full">
                Thoughtfully designed skincare essentials for balanced, healthy-
                <br className="ed-br" />
                looking skin. Everything you need for a simpler daily routine.
              </span>
              {/* phones: the same words, shortened to two lines */}
              <span className="ed-sub-short">Thoughtfully designed essentials for balanced, healthy-looking skin.</span>
            </p>
          </div>
        </div>
        <ul className="ed-plates">
          {PLATES.map((p) => (
            <li key={p.k} className="ed-plate">
              <Img k={p.k} sizes="(max-width: 760px) 100vw, 33vw" alt={p.alt} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
