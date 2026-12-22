import { useId } from 'react'
import wmMainRaw from '../assets/brand/skinorder-wordmark-main.svg?raw'

/* The hero's huge "skinorder", drawn with the approved wordmark (the main version,
   src/assets/brand/skinorder-wordmark-main.svg, from mockups/wordmark-geo/final).
   Its paths are used verbatim; only the box each letter is shown in is cut here,
   so every letter can rise in on its own like the type did. The boxes tile with no
   gap or overlap, so the letters keep the wordmark's exact spacing. The i and n are
   one stroke in the wordmark and stay one glyph here. */

/** the hero's stroke weight. The wordmark is drawn at 20 so it holds up small (navbar, box);
    at hero size that reads heavy, so here the same centre-lines are drawn lighter. Only the
    weight changes: every curve, joint and spacing stays the wordmark's own. The i's dot keeps
    its proportion to the stroke (radius 10.8 at 20). */
const SW = 11
const PATHS = wmMainRaw
  .match(/<path [^>]*\/>/g)!
  .map((p) =>
    p
      .replace(/stroke-width="[\d.]+"/, `stroke-width="${SW}"`)
      .replace(/^<path d="M177\.2,-127\.2 a10\.8,10\.8 0 1 0 21\.6,0 a10\.8,10\.8 0 1 0 -21\.6,0/, () => {
        const r = (10.8 * SW) / 20
        return `<path d="M${188 - r},-127.2 a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0`
      }),
  )
const CLIP = wmMainRaw.match(/<clipPath[\s\S]*?<\/clipPath>/)![0]

/** each glyph: the wordmark's path indexes and the x-range of its box (cut midway between letters) */
export const GLYPHS: { p: number[]; x0: number; x1: number }[] = [
  { p: [0], x0: 10 - SW / 2 - 2, x1: 80 }, // s (box starts at the s's own left edge)
  { p: [1, 2, 3], x0: 80, x1: 173 }, // k
  { p: [4, 5], x0: 173, x1: 322.5 }, // i–n, one stroke
  { p: [6], x0: 322.5, x1: 440.7 }, // o
  { p: [7], x0: 440.7, x1: 506.5 }, // r
  { p: [8, 9], x0: 506.5, x1: 622 }, // d
  { p: [10], x0: 622, x1: 739.6 }, // e
  { p: [11], x0: 739.6, x1: 798.6 + 2 }, // r (box ends at the r's flag)
]
/** the vertical band shown: ascender top (-138) to the round letters' overshoot below the baseline (~12) */
const Y0 = -141
const Y1 = 15
const BOX = Y1 - Y0

/** one letter of the wordmark, lit from above and fading into the page below, like the type before it.
    The colour is drawn opaque and the fade is a mask over the whole letter, so where strokes
    cross (k, d) they read as one shape instead of doubling up. */
export function WordGlyph({ g }: { g: (typeof GLYPHS)[number] }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const col = `hzc-${uid}`
  const fade = `hzf-${uid}`
  const w = g.x1 - g.x0
  const inner = g.p
    .map((i) => PATHS[i])
    .join('')
    .replaceAll('currentColor', `url(#${col})`)
    .replaceAll('so-wm-', `hzw-${uid}-`)
  const clip = CLIP.replaceAll('so-wm-', `hzw-${uid}-`)
  const band = `x1="0" y1="${Y0}" x2="0" y2="${Y1 + 22}" gradientUnits="userSpaceOnUse"`
  return (
    <svg
      className="hz-glyph"
      viewBox={`${g.x0} ${Y0} ${w} ${BOX}`}
      style={{ ['--gw' as string]: w / BOX }}
      aria-hidden
      dangerouslySetInnerHTML={{
        __html:
          `<defs>${clip}` +
          `<linearGradient id="${col}" ${band}><stop offset="0" stop-color="#c49a83"/><stop offset=".42" stop-color="#c9a08a"/><stop offset=".86" stop-color="#ecd6c8"/></linearGradient>` +
          `<linearGradient id="${fade}-g" ${band}><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#fff" stop-opacity=".72"/><stop offset=".86" stop-color="#fff" stop-opacity=".15"/></linearGradient>` +
          `<mask id="${fade}" maskUnits="userSpaceOnUse" x="${g.x0 - 20}" y="${Y0 - 20}" width="${w + 40}" height="${BOX + 40}"><rect x="${g.x0 - 20}" y="${Y0 - 20}" width="${w + 40}" height="${BOX + 40}" fill="url(#${fade}-g)"/></mask>` +
          `</defs><g mask="url(#${fade})">${inner}</g>`,
      }}
    />
  )
}
