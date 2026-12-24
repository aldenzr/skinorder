import { useEffect, useRef, type RefObject } from 'react'
import { useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { GLYPHS } from './HeroWord'

/* ── The name merging into the navbar wordmark ──────────────
   As the page scrolls, the hero's huge "skinorder" shrinks and rises toward the wordmark in
   the bar (which never changes), on one straight, even glide: it closes the distance in step
   with its size, so it reaches the bar's wordmark only once the two are close in size (a big
   name never sits over a small one), and it dissolves into the wordmark as it lands on it.
   Every value is a function of the scroll position, read through a short, soft spring so a mouse wheel's notches glide instead of stepping; scrolling back retraces
   the same path and at the top every transform is zero.
   Only transform and opacity change: the page never re-lays out while scrolling.
   The name is drawn in fixed windows (HeroCard.tsx, .hz-wl), so it holds its place on screen
   while the page moves under it and needs no correction for the scroll: nothing to lag behind.

   Both drawings share one coordinate system (wordmark units, x-height 100): the hero shows
   the main wordmark glyph by glyph (HeroWord.tsx); the bar shows the nav version, whose
   i–n U-turn is 7 units wider, so the letters after it sit 7 units further right. */

const NAV_VB_X = -3 // nav wordmark viewBox: -3 -145 811.6 190
const NAV_VB_Y = -145
const NAV_VB_H = 190
const GLYPH_Y0 = -141 // the band each hero glyph shows (HeroWord.tsx)
const GLYPH_BOX = 156
const NAV_SHIFT = 7 // letters after the i–n sit this much further right in the nav drawing
// the name dissolves into the bar's wordmark from this size ratio down to 1, which is where it
// first reaches the wordmark on its glide
const FADE_OVER = 0.8
// the glide on the scroll position: critically damped (no overshoot), about 0.35s to settle, so
// it smooths a wheel's notches without trailing behind the page
const MERGE_SPRING = { stiffness: 130, damping: 14.4, mass: 0.4, restDelta: 0.01 } as const
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
// the merge's pace: nearly even over the whole scroll, only a touch softer as it starts and as it lands
const pace = (p: number) => p + 0.35 * (smooth(p) - p)

type Glyph = { L: number; T: number; pad: number; line: number }
type Line = { first: number; last: number; svgTop: number }
type Geo = {
  D: number // scroll distance over which the merge runs
  u: number // px per wordmark unit in the hero
  un: number // px per wordmark unit in the bar
  navL: number // the bar wordmark's left edge (px, viewport)
  navT: number // its top once the bar has settled into its scrolled height
  glyphs: Glyph[]
  lines: Line[]
  phone: boolean // the name set on two lines (phones, portrait tablets)
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
// eases in and settles softly, so the word gathers itself and lands instead of shrinking at a constant rate
export const mergeEase = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)
const navX = (i: number) => GLYPHS[i].x0 + (i >= 3 ? NAV_SHIFT : 0)

function pageOffset(el: HTMLElement) {
  let x = 0
  let y = 0
  let e: HTMLElement | null = el
  while (e) {
    x += e.offsetLeft
    y += e.offsetTop
    e = e.offsetParent as HTMLElement | null
  }
  return { x, y }
}

export function useWordMerge(sec: RefObject<HTMLElement | null>, reduce: boolean | null) {
  const { scrollY: rawY } = useScroll()
  // the scroll position, glided: wheel notches and flicks become one continuous motion
  const scrollY = useSpring(rawY, MERGE_SPRING)
  const geo = useRef<Geo | null>(null)
  const tick = useMotionValue(0)

  useEffect(() => {
    if (reduce) return
    const measure = () => {
      const hz = sec.current
      const logo = document.querySelector<SVGSVGElement>('.o-logo svg')
      // measured in the bar window, which starts at the top of the screen: its letters' offsets are screen positions
      const word = hz?.querySelector<HTMLElement>('.hz-wl-bar .hz-word-in')
      if (!hz || !logo || !word) return
      const chs = Array.from(hz.querySelectorAll<HTMLElement>('.hz-wl-bar .hz-ch'))
      if (chs.length !== GLYPHS.length) return
      const fs = parseFloat(getComputedStyle(word).fontSize)
      const u = (0.72 * fs) / GLYPH_BOX
      const lr = logo.getBoundingClientRect()
      const un = lr.height / NAV_VB_H
      const root = getComputedStyle(document.documentElement)
      const barS = parseFloat(root.getPropertyValue('--nav-bar-s')) || 64
      const pb = parseFloat(root.getPropertyValue('--pb')) || 0
      const glyphs: Glyph[] = []
      const lines: Line[] = []
      chs.forEach((ch, i) => {
        const o = pageOffset(ch)
        const pad = parseFloat(getComputedStyle(ch).paddingTop)
        const prev = glyphs[i - 1]
        let line = prev ? prev.line : 0
        if (prev && Math.abs(o.y - prev.T) > 4) line += 1
        if (!lines[line]) lines[line] = { first: i, last: i, svgTop: o.y + pad }
        lines[line].last = i
        glyphs.push({ L: o.x, T: o.y, pad, line })
      })
      geo.current = {
        // done while most of the hero is still on screen
        D: hz.offsetHeight * 0.45,
        u,
        un,
        navL: lr.left,
        navT: pb + barS / 2 - lr.height / 2,
        glyphs,
        lines,
        phone: lines.length > 1,
      }
      tick.set(tick.get() + 1)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (sec.current) ro.observe(sec.current)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [reduce, sec, tick])

  const progress = useTransform([scrollY, tick], ([y]: number[]) => {
    const g = geo.current
    return !g || reduce ? 0 : clamp01(y / g.D)
  })
  // the name's opacity: full while it travels, then it dissolves into the bar's wordmark from the
  // moment it reaches it, reaching zero exactly as it lands on it (same size, same place)
  const fade = useTransform([scrollY, tick], ([y]: number[]) => {
    const g = geo.current
    if (!g || reduce) return 1
    const q = pace(clamp01(y / g.D))
    const r = Math.pow(g.un / g.u, q - 1) // the name's size over the bar wordmark's
    // eases out of full strength as it reaches the wordmark, then thins steadily to nothing at the
    // landing, so the name is still seen arriving and never blinks out short of it
    const t = clamp01((r - 1) / FADE_OVER)
    return t * (2 - t)
  })
  return { progress, scrollY, tick, geo, fade }
}

/** the transform of one letter's box at the current scroll position */
export function useGlyphMerge(
  i: number,
  m: { scrollY: MotionValue<number>; tick: MotionValue<number>; geo: RefObject<Geo | null> },
  reduce: boolean | null,
) {
  let lastY = NaN
  let last: { x: number; y: number; s: number } | null = null
  const at = (y: number) => {
    // one calculation per frame for this letter's x, y and scale together
    if (y === lastY) return last
    lastY = y
    last = calc(y)
    return last
  }
  const calc = (y: number) => {
    const g = m.geo.current
    if (!g || reduce) return null
    const p = pace(clamp01(y / g.D))
    if (p === 0) return null
    const gl = g.glyphs[i]
    const line = g.lines[gl.line]
    const f = g.glyphs[line.first]
    const k = g.un / g.u
    // the size shrinks at an even pace in perceived size
    const sc = Math.pow(k, p)
    const s = g.u * sc
    // how much of the way is left: 1 at the start, 0 at the bar's wordmark, at the same pace as the
    // size. Each line's top-left corner and each letter's spacing follow it, so every letter travels
    // on a straight line at an even speed; the name is still below the bar's wordmark until the two
    // are close in size (about 2x), then it glides onto it
    const left = 1 - p
    // where this line sits in the bar's wordmark: its left edge, and the top of the glyph band
    const lx = g.navL + (navX(line.first) - NAV_VB_X) * g.un
    const ty = g.navT + (GLYPH_Y0 - NAV_VB_Y) * g.un
    const lineX = lx + (f.L - lx) * left
    const lineT = ty + (line.svgTop - ty) * left
    // this letter's place from the line's first letter, in wordmark units: the hero's spacing at
    // the start, the bar drawing's at the end
    const off0 = (gl.L - f.L) / g.u
    const off1 = navX(i) - navX(line.first)
    const off = off1 + (off0 - off1) * left
    return { x: lineX + off * s - gl.L, y: lineT - gl.pad * sc - gl.T, s: sc }
  }
  const x = useTransform([m.scrollY, m.tick], ([y]: number[]) => at(y)?.x ?? 0)
  const y = useTransform([m.scrollY, m.tick], ([y]: number[]) => at(y)?.y ?? 0)
  const scale = useTransform([m.scrollY, m.tick], ([y]: number[]) => at(y)?.s ?? 1)
  return { x, y, scale }
}
