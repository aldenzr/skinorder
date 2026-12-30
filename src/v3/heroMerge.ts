import { useLayoutEffect, type RefObject } from 'react'
import { useMotionValue } from 'motion/react'
import { GLYPHS, HERO_MASK, HERO_STOPS, WORD_COL, WORD_FADE } from './HeroWord'

/* ── The name merging into the navbar wordmark ──────────────
   As the page scrolls, the hero's huge "skinorder" shrinks and rises toward the wordmark in
   the bar (which never changes), on one straight, even glide: it closes the distance in step
   with its size, so it reaches the bar's wordmark only once the two are close in size (a big
   name never sits over a small one), and it dissolves into the wordmark as it lands on it.
   Every value is a function of the page's scroll position, read once per frame by one loop that
   writes every letter, the name's look and the hand-over together (useWordMerge), so nothing can
   fall a frame behind anything else. The position is the page's own: a mouse wheel already glides
   (Lenis, smoothScroll.ts), and nothing is added on top, so the name moves exactly with the page.
   Scrolling back retraces the same path and at the top every transform is zero.
   Nothing here re-lays out the page, and React never renders while scrolling.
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
// the hand-over to the bar's wordmark. The name arrives already looking like it (weight, colour,
// U-turn: see the look below), so it stays whole all the way and the two trade places in one
// frame at the very end of the glide, where the name is within half a pixel of the wordmark and
// matches its weight. They are never both drawn: overlapping, their soft edges would add up and
// the word would darken for a moment
const HAND_OVER = 0.9985
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
// the merge's pace: nearly even over the whole scroll, only a touch softer as it starts and as it lands
const pace = (p: number) => p + 0.35 * (smooth(p) - p)

/* ── The name's look on the way into the bar ──
   In the hero the name is the wordmark drawn light (stroke 11), in the warm gradient that fades
   into the page; the bar's wordmark is the same drawing at stroke 20 in solid ink, with a wider
   i–n U-turn. The name becomes the bar's wordmark on its glide: weight, colour, fade and the U-turn
   all follow the same scroll position as its size and place, so by the time it dissolves into
   the bar it already looks like the wordmark it lands on. */
const HERO_SW = 11
const BAR_SW = 20
// the look starts changing once the name is this many times the bar wordmark's size, and is
// complete as it lands (size 1)
const LOOK_FROM = 4
type Lab = [number, number, number]
const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
const unlin = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)
// colours are mixed in OKLab, so the cream darkens to the ink at an even perceived pace and stays warm on the way
function toLab([r8, g8, b8]: number[]): Lab {
  const [r, g, b] = [lin(r8), lin(g8), lin(b8)]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
function fromLab([L, A, B]: Lab) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186168 * m + 1.707614701 * s,
  ].map((c) => Math.round(Math.min(255, Math.max(0, unlin(c)))))
  return `rgb(${rgb.join(',')})`
}
const mixLab = (a: Lab, b: Lab, t: number): Lab => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const HERO_LAB = HERO_STOPS.map((h) => toLab(hexRgb(h)))
// the i–n stroke: the hero (main) wordmark's U-turn at m = 0, the bar (nav) wordmark's at m = 1
const inPath = (m: number) => {
  const v = (a: number, b: number) => +(a + (b - a) * m).toFixed(2)
  const y = v(-30.4, -33.9)
  const r = v(22, 25.5)
  return `M188,-100 V${y} A${r},${r} 0 0 0 ${v(232, 239)},${y} V-55.1 A36.5,36.5 0 0 1 ${v(305, 312)},-55.1 V0`
}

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
const shiftOf = (i: number) => (i >= 3 ? NAV_SHIFT : 0)
const navX = (i: number) => GLYPHS[i].x0 + shiftOf(i)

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
  // how far the merge has come (0 at the top, 1 landed): the hero eases its pointer depth off with it
  const progress = useMotionValue(0)

  useLayoutEffect(() => {
    const hz = sec.current
    const logoBox = document.querySelector<HTMLElement>('.o-nav .o-logo')
    if (reduce || !hz || !logoBox) return
    const logo = logoBox.querySelector<SVGSVGElement>('svg')
    // everything the loop writes, found once
    const words = Array.from(hz.querySelectorAll<HTMLElement>('.hz-word-in'))
    const wins = Array.from(hz.querySelectorAll<HTMLElement>('.hz-wl')).map((w) => Array.from(w.querySelectorAll<HTMLElement>('.hz-ch')))
    const groups = Array.from(hz.querySelectorAll<SVGGElement>('.hz-glyph .hz-g'))
    const dots = Array.from(hz.querySelectorAll<SVGPathElement>('.hz-glyph .hz-dot'))
    const ins = Array.from(hz.querySelectorAll<SVGPathElement>('.hz-glyph .hz-in'))
    const colStops = Array.from(document.querySelectorAll<SVGStopElement>(`#${WORD_COL} stop`))
    const fadeStops = Array.from(document.querySelectorAll<SVGStopElement>(`#${WORD_FADE}-g stop`)).slice(1)
    if (!logo || words.length === 0 || wins.some((w) => w.length !== GLYPHS.length)) return

    let geo: Geo | null = null
    const measure = () => {
      // measured in the bar window, which starts at the top of the screen: its letters' offsets are
      // screen positions. Transforms do not change offsets, so this reads the letters' resting places
      const word = hz.querySelector<HTMLElement>('.hz-wl-bar .hz-word-in')!
      const chs = wins[wins.length - 1]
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
      geo = {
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
      // the bar wordmark's colour, read again (the page's styles are settled by now)
      ink = toLab(
        getComputedStyle(logoBox)
          .color.match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number),
      )
      lastY = NaN
      lastT = -1
    }

    let ink: Lab = [0, 0, 0]
    let lastY = NaN
    let lastT = -1
    let lastOn = -1
    let merging = false

    // one frame of the merge, from the page's scroll position
    const apply = (y: number) => {
      const g = geo
      if (!g) return
      const q = clamp01(y / g.D)
      const p = pace(q)
      progress.set(q)
      if (p > 0 !== merging) hz.classList.toggle('is-merging', (merging = p > 0))

      // the look: weight, colour, fade and U-turn, on a log scale of the name's size over the bar
      // wordmark's, so it changes at the pace the eye sees the size shrinking. Only written when it changed
      const r = Math.pow(g.un / g.u, p - 1)
      const from = Math.min(LOOK_FROM, g.u / g.un)
      const t = smooth(1 - Math.log(Math.max(r, 1)) / Math.log(from))
      if (t !== lastT) {
        lastT = t
        const sw = HERO_SW + (BAR_SW - HERO_SW) * t
        const swS = sw.toFixed(3)
        for (const el of groups) el.setAttribute('stroke-width', swS)
        // the i's dot keeps its proportion to the stroke, grown about its centre
        const k = sw / HERO_SW
        const dotT = t > 0 ? `translate(188 -127.2) scale(${k.toFixed(4)}) translate(-188 127.2)` : ''
        for (const el of dots) {
          if (dotT) el.setAttribute('transform', dotT)
          else el.removeAttribute('transform')
        }
        HERO_LAB.forEach((c, i) => colStops[i]?.setAttribute('stop-color', t > 0 ? fromLab(mixLab(c, ink, t)) : HERO_STOPS[i]))
        HERO_MASK.forEach((o, i) => fadeStops[i]?.setAttribute('stop-opacity', (o + (1 - o) * t).toFixed(3)))
        // the U-turn opens with the spacing after it (below), so the gap between the n and the o stays the same
        const d = inPath(t)
        for (const el of ins) el.setAttribute('d', d)
      }

      // every letter: its box's move and scale
      const k = g.un / g.u
      const sc = Math.pow(k, p) // the size shrinks at an even pace in perceived size
      const s = g.u * sc
      // how much of the way is left: 1 at the start, 0 at the bar's wordmark, at the same pace as the
      // size. Each line's top-left corner and each letter's spacing follow it, so every letter travels
      // on a straight line at an even speed; the name is still below the bar's wordmark until the two
      // are close in size (about 2x), then it glides onto it
      const left = 1 - p
      const ty = g.navT + (GLYPH_Y0 - NAV_VB_Y) * g.un
      for (let i = 0; i < GLYPHS.length; i++) {
        let tf = ''
        if (p > 0) {
          const gl = g.glyphs[i]
          const line = g.lines[gl.line]
          const f = g.glyphs[line.first]
          // where this line sits in the bar's wordmark: its left edge, and the top of the glyph band
          const lx = g.navL + (navX(line.first) - NAV_VB_X) * g.un
          const lineX = lx + (f.L - lx) * left
          const lineT = ty + (line.svgTop - ty) * left
          // this letter's place from the line's first letter, in wordmark units: the hero's spacing at
          // the start, the bar drawing's at the end. The bar drawing's wider U-turn moves the letters
          // after it with the look, as the U-turn itself opens
          const off0 = (gl.L - f.L) / g.u
          const base = GLYPHS[i].x0 - GLYPHS[line.first].x0
          const off = base + (off0 - base) * left + (shiftOf(i) - shiftOf(line.first)) * t
          tf = `translate3d(${(lineX + off * s - gl.L).toFixed(2)}px,${(lineT - gl.pad * sc - gl.T).toFixed(2)}px,0) scale(${sc.toFixed(5)})`
        }
        for (const w of wins) w[i].style.transform = tf
      }

      // the hand-over, in the same frame for both: the name until it lands, then the bar's wordmark.
      // Without the merge measured, the bar's wordmark simply shows
      const on = p < HAND_OVER ? 0 : 1
      if (on !== lastOn) {
        lastOn = on
        for (const w of words) w.style.opacity = on ? '0' : ''
        logoBox.style.opacity = on ? '' : '0'
      }
    }

    // the loop: runs only while the page is scrolling (or settling), and reads the position the
    // page has this frame. It starts from the scroll event, so it runs after the smooth scroll has
    // moved the page in the same frame
    let raf = 0
    let idle = 0
    const frame = () => {
      const y = window.scrollY
      if (y !== lastY) {
        lastY = y
        idle = 0
        apply(y)
      } else if (++idle > 30) {
        raf = 0
        return
      }
      raf = requestAnimationFrame(frame)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const remeasure = () => {
      measure()
      apply(window.scrollY)
      lastY = window.scrollY
    }

    remeasure()
    const ro = new ResizeObserver(remeasure)
    ro.observe(hz)
    window.addEventListener('resize', remeasure)
    window.addEventListener('scroll', wake, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', remeasure)
      window.removeEventListener('scroll', wake)
      hz.classList.remove('is-merging')
      for (const w of wins) for (const ch of w) ch.style.transform = ''
      for (const w of words) w.style.opacity = ''
      logoBox.style.opacity = ''
      for (const el of groups) el.setAttribute('stroke-width', String(HERO_SW))
      for (const el of dots) el.removeAttribute('transform')
      HERO_STOPS.forEach((c, i) => colStops[i]?.setAttribute('stop-color', c))
      HERO_MASK.forEach((o, i) => fadeStops[i]?.setAttribute('stop-opacity', String(o)))
      for (const el of ins) el.setAttribute('d', inPath(0))
    }
  }, [reduce, sec, progress])

  return { progress }
}
