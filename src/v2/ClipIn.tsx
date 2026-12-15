import { motion } from 'motion/react'
import { EASE } from '../lib/Reveal'

/**
 * Image reveal that wipes up from the bottom edge.
 * The in-view trigger sits on an unclipped wrapper: an element that starts fully clipped never intersects.
 */
export function ClipIn({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div initial="h" whileInView="s" viewport={{ once: true, amount: 0.2 }}>
      <motion.div
        className={className}
        variants={{
          h: { clipPath: 'inset(100% 0% 0% 0%)' },
          s: { clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: 1.3, ease: EASE, delay } },
        }}
      >
        <motion.div variants={{ h: { scale: 1.14 }, s: { scale: 1, transition: { duration: 1.8, ease: EASE, delay } } }} style={{ height: '100%' }}>
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
