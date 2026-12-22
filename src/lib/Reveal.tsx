import { useRef } from 'react'
import { motion, useInView, type HTMLMotionProps } from 'motion/react'

import { DUR, EASE, RISE } from './motion'

export { EASE }

/** Fades and lifts its children the first time they scroll into view. */
export function Reveal({ delay = 0, y = RISE.l, children, ...rest }: HTMLMotionProps<'div'> & { delay?: number; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ delay, duration: DUR.base, ease: EASE }}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

/** Headline whose lines rise out of a mask, one after another.
 *  The trigger watches the (unclipped) wrapper: the masked lines themselves never intersect. */
export function Lines({ lines, className = '', delay = 0 }: { lines: React.ReactNode[]; className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.5 })
  return (
    <span ref={ref} className={'lines ' + className}>
      {lines.map((l, i) => (
        <span className="lines-row" key={i}>
          <motion.span initial={{ y: '106%' }} animate={seen ? { y: 0 } : { y: '106%' }} transition={{ delay: delay + i * 0.09, duration: 0.95, ease: EASE }}>
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
