/* One motion system for the whole page.
 * Rest states never depend on these: they only shape how things arrive and move. */

/** The house curve: quick to start, long soft landing. */
export const EASE = [0.22, 1, 0.36, 1] as const

/** Durations, in seconds. */
export const DUR = {
  /** state changes: hovers, swaps, small toggles */
  fast: 0.4,
  /** most entrances: text, labels, cards */
  base: 0.9,
  /** large pieces: section photos, stages */
  slow: 1.15,
} as const

/** Gap between siblings that arrive together. */
export const STAGGER = 0.07

/** How far an entering element travels, in px. */
export const RISE = { s: 12, m: 18, l: 28 } as const

/** When an entrance fires: once, as soon as half the element is in view. */
export const VIEW = { once: true, amount: 0.5 } as const

/** Every section heading arrives the same way: a short rise and fade, once, when most of it
 *  is in view. Spread onto a motion.h2. */
export const HEADING_IN = {
  initial: { opacity: 0, y: RISE.m },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.6 },
  // a little quicker than other entrances: the house curve's long landing makes an 18px rise
  // feel slow at 0.9s; at 0.7s it reads as settled while the reader's eye arrives
  transition: { duration: 0.7, ease: EASE },
} as const

/** The spring between scroll position and scroll-linked motion: it glides with
 *  the page instead of stepping with each wheel notch, and settles without overshoot. */
export const SCROLL_SPRING = { stiffness: 120, damping: 30, mass: 0.4, restDelta: 0.0005 } as const

/** The Shop row's glide. Spring rates are in 1/s (critically damped: no overshoot);
 *  a rate of 6.5 lands in about 0.7s, 10 in about 0.45s. */
export const GLIDE = {
  /** how tightly the row follows wheel and trackpad */
  wheel: 10,
  /** the slower, softer glide onto a card, and after a throw */
  settle: 6.5,
  /** wheel distance per pixel of input: a little under 1:1 */
  wheelGain: 0.7,
  /** pause after the last wheel event before easing onto a card, ms */
  settleAfter: 160,
  /** a push shorter than this (px) settles back; longer moves on to the next card */
  nudge: 24,
  /** how far a throw carries: seconds of release speed */
  throw: 0.26,
} as const
