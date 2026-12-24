import { useEffect, useRef, type RefObject } from 'react'
import { useMotionValue, useScroll, useTransform, type MotionValue } from 'motion/react'
import { GLYPHS } from './HeroWord'

/* ── The name merging into the navbar wordmark ──────────────
   As the page scrolls, the hero's huge "skinorder" shrinks and rises toward the wordmark in
   the bar (which never changes). While it is still much larger it waits just under the bar's
   wordmark, so a big name never sits over a small one; once the two are close in size it rises
   onto it, letter for letter, and dissolves into it as it lands.
   Every value is a pure function of the scroll position (no springs, timers or state),
   so scrolling back retraces the same path and at the top every transform is zero.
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
const BAND = GLYPH_BOX
const NAV_SHIFT = 7 // letters after the i–n sit this much further right in the nav drawing
const INK_TOP = 3 // the hero glyphs' ink starts this many units below their band (ascenders at -138)
const NAV_INK_BOTTOM = 12 // the bar wordmark's lowest ink (round letters' overshoot), in units
const GAP = 6 // px of clear space kept between the bar's wordmark and the name's top
const SOFT = 18 // px over which the stop is eased in
// max(x, 0) with the corner rounded over ±SOFT; exactly x (or 0) outside it, so nothing moves at the top of the page
// how close in size to the bar's wordmark (ratio) the name has to be before it may rise into it
const LAND_FROM = 1.8
// the name dissolves into the bar's wordmark over the last part of the landing (size ratio 1 + this)
const FADE_OVER = 0.45
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const softFloor = (x: number) => (x >= SOFT ? x : x <= -SOFT ? 0 : ((x + SOFT) * (x + SOFT)) / (4 * SOFT))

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
  const { scrollY } = useScroll()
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
  // the name's opacity: full while it travels and rises, then it dissolves into the bar's
  // wordmark over the last stretch, reaching zero exactly as it lands on it (same size, same place)
  const fade = useTransform([scrollY, tick], ([y]: number[]) => {
    const g = geo.current
    if (!g || reduce) return 1
    const q = clamp01(y / g.D)
    const r = Math.pow(g.un / g.u, q - 1) // the name's size over the bar wordmark's
    return smooth((r - 1) / FADE_OVER)
  })
  return { progress, scrollY, tick, geo, fade }
}

/** the transform of one letter's box at the current scroll position */
export function useGlyphMerge(
  i: number,
  m: { scrollY: MotionValue<number>; tick: MotionValue<number>; geo: RefObject<Geo | null> },
  reduce: boolean | null,
) {
  const at = (y: number) => {
    const g = m.geo.current
    if (!g || reduce) return null
    const p = clamp01(y / g.D)
    if (p === 0) return null
    const gl = g.glyphs[i]
    const line = g.lines[gl.line]
    const f = g.glyphs[line.first]
    const k = g.un / g.u
    // the size shrinks at an even pace in perceived size
    const sc = Math.pow(k, p)
    const s = g.u * sc
    // the line closes in on its place in the bar's wordmark in step with the size, so the
    // name gathers itself onto the bar's wordmark and lands on it instead of arriving beside it
    const gc = Math.pow((sc - k) / (1 - k), 1.35)
    const half = BAND / 2
    const cy0 = line.svgTop + half * g.u
    const cy1 = g.navT + (GLYPH_Y0 + half - NAV_VB_Y) * g.un
    if (g.phone) {
      // phones: each line keeps its left edge on the way from where it stood to its place in the
      // bar's wordmark, so the name never reaches past the bar's left margin or the screen; it
      // rests just under the bar's wordmark while it is much larger, then rises onto it and lands
      const lx = g.navL + (navX(line.first) - NAV_VB_X) * g.un
      const x0 = f.L
      const ty1 = g.navT + (GLYPH_Y0 - NAV_VB_Y) * g.un
      const lineX = lx + (x0 - lx) * gc
      const lineT = ty1 + (line.svgTop - ty1) * gc
      const topT = ty1 + (g.lines[0].svgTop - ty1) * gc + INK_TOP * s
      const floor = g.navT + (NAV_INK_BOTTOM - NAV_VB_Y) * g.un + GAP
      const r = sc / k
      const hold = 1 - smooth((LAND_FROM - r) / (LAND_FROM - 1))
      const lift = (softFloor(topT - floor) - (topT - floor)) * hold
      const e = mergeEase(p)
      const off0 = (gl.L - f.L) / g.u
      const off1 = navX(i) - navX(line.first)
      const off = off0 + (off1 - off0) * e
      return { x: lineX + off * s - gl.L, y: lineT + lift - gl.pad * sc - gl.T, s: sc }
    }
    // the name's left edge travels straight to the bar wordmark's left edge while it shrinks,
    // so it never swings out past the wordmark and back on its way in
    const lx = g.navL + (navX(line.first) - NAV_VB_X) * g.un
    const leftX = lx + (f.L - lx) * gc
    let cy = cy1 + (cy0 - cy1) * gc
    // while it is much larger than the bar's wordmark its top eases to a stop just under it; as
    // the sizes meet, that stop lets go smoothly and the name rises onto the wordmark and lands
    const top = g.lines[0]
    const cyTop = g.navT + (GLYPH_Y0 + half - NAV_VB_Y) * g.un
    const topPath = cyTop + (top.svgTop + half * g.u - cyTop) * gc - half * s + INK_TOP * s
    const floor = g.navT + (NAV_INK_BOTTOM - NAV_VB_Y) * g.un + GAP
    const hold = 1 - smooth((LAND_FROM - sc / k) / (LAND_FROM - 1))
    cy += (softFloor(topPath - floor) - (topPath - floor)) * hold
    // this letter's place from the line's centre, in wordmark units: the hero's spacing at the
    // start, the bar drawing's at the end
    const e = mergeEase(p)
    const off0 = (gl.L - f.L) / g.u
    const off1 = navX(i) - navX(line.first)
    const off = off0 + (off1 - off0) * e
    return { x: leftX + off * s - gl.L, y: cy - half * s - gl.pad * sc - gl.T, s: sc }
  }
  const x = useTransform([m.scrollY, m.tick], ([y]: number[]) => at(y)?.x ?? 0)
  const y = useTransform([m.scrollY, m.tick], ([y]: number[]) => at(y)?.y ?? 0)
  const scale = useTransform([m.scrollY, m.tick], ([y]: number[]) => at(y)?.s ?? 1)
  return { x, y, scale }
}
