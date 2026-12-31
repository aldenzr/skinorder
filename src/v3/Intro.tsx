import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import symRaw from '../assets/brand/skinorder-symbol.svg?raw'
import { buildField, inEnvelope, type LogoField } from './logoField'
import './intro.css'

/* ── Opening ───────────────────────────────
   One centred mark becomes a window onto the hero photograph,
   the window passes through a short sequence of shapes, each growing a little and then
   holding, while the field behind it changes tone, and the last shape opens to the
   whole screen, which by then simply is the hero.
   1  a warm taupe field; the original Skinorder symbol, small, centred (optically)
   2  the photograph fills the symbol: the mark is now a window
   3  the symbol grows into a large window; the field deepens to the hero's ink
   4  the symbol unfolds, as one liquid shape: the hair line draws into her head, the
      dark of her face softens into one rounded pool, the pool shrinks to a point, and
      the outer contour never moves, leaving the symbol's own silhouette; the field
      lifts to clay on the same curve
   5  that silhouette keeps growing until it covers the screen; the hero's name, words,
      card and bar come in
   What shows through the window is the live hero underneath (nothing is copied); the
   veil is one SVG rect under a mask, so per frame only the mask's shapes change.
   The symbol's path is used verbatim (never edited), only placed and scaled. */

const SYM_D = symRaw.match(/ d="([^"]+)"/)![1]
const SYM_AR = 880 / 1530 // drawn width / height (its inked box)
// optical anchor: halfway between the inked box's centre (977, 999) and its mass centre (1000, 1044) across;
// the box centre down, the mark then set a touch above the screen's middle, as the reference sets its letter
const ANCHOR = { x: 988.5, y: 999 }
// the unfolded silhouette, measured the same way, balances 2 units further right
const ANCHOR_X_SIL = 990.5 // halfway between its box centre (978) and its mass centre (1003), as for the symbol

const F1 = [138, 120, 109] // warm taupe
const F2 = [42, 33, 28] // the hero's ink
const F3 = [201, 173, 154] // clay

/* timeline, ms (the reference: a quick eased grow, then a hold, per shape) */
const T = {
  mark0: 250, mark: 650, // the faint mark appears
  gateMin: 1000, // the window opens no earlier, and not before the photo is decoded
  fill: 520, // the photograph fills the mark
  grow0: 640, grow: 620, // the mark grows into the large window (field deepens)
  hold2: 420,
  unfold: 1200, // the symbol unfolds into its silhouette (field lifts)
  hold3: 180,
  full: 1000, // the silhouette grows until it covers the screen
  finaleLead: 280,
  skip: 600,
}

function bez(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 6; i++) {
      const f = ((ax * t + bx) * t + cx) * t - x
      const d = (3 * ax * t + 2 * bx) * t + cx
      if (Math.abs(d) < 1e-6) break
      t -= f / d
    }
    return ((ay * t + by) * t + cy) * t
  }
}
const eOut = bez(0.22, 1, 0.36, 1)
const eGrow = bez(0.33, 0, 0.12, 1)
const eFull = bez(0.76, 0, 0.24, 1)
const eFade = bez(0.45, 0, 0.55, 1)
const eGo = bez(0.55, 0, 0.2, 1) // the last growth: leaves its hold gently but at once, then sweeps out
const c01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const seg = (t: number, a: number, d: number) => c01((t - a) / d)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const css = (c: number[]) => `rgb(${c.map((v) => Math.round(v)).join(',')})`

interface Geo {
  W: number
  H: number
  cx: number
  cy: number // the mark's optical centre on screen
  hSmall: number // the mark's height, small and large
  hLarge: number
  sEnd: number // the silhouette's scale (px per symbol unit) once it covers the screen
  dx: number // how far her photo is drawn across so she stands in the middle of the windows
}
/* her subject (the serum in her hand and her face) sits at about 60% across the 16:9 photo; set a touch right of the serum so her face sits inside the silhouette, clear of its brow */
const SUBJECT_X = 0.605
function geometry(stage: HTMLElement | null, field: LogoField | null): Geo {
  if (stage) stage.style.translate = ''
  const her = document.querySelector('.hz .hz-her')?.getBoundingClientRect()
  const W = innerWidth
  const H = innerHeight
  const phone = W < 700
  // small: a quiet mark, about a sixth of the screen's height on desktop, a little less on phones
  const hSmall = phone ? Math.min(118, H * 0.15, W * 0.3) : Math.min(150, Math.max(112, H * 0.16))
  // large: as the reference's second shape, four fifths of the height, or what the width allows on phones
  const hLarge = Math.min(H * 0.78, (W * (phone ? 0.8 : 0.5)) / SYM_AR)
  const dx = her && her.width > W * 0.5 ? W / 2 - (her.left + her.width * SUBJECT_X) : 0
  const cx = W / 2, cy = H * 0.49
  // the smallest scale at which the silhouette covers every point of the screen (with a little to spare)
  let sEnd = (hLarge / 1530) * 40
  if (field) {
    const covers = (s: number) => {
      for (let i = 0; i <= 10; i++)
        for (let j = 0; j <= 10; j++) {
          const x = (W * i) / 10, y = (H * j) / 10
          if (!inEnvelope(field, ANCHOR_X_SIL + (x - cx) / s, ANCHOR.y + (y - cy) / s, -24)) return false
        }
      return true
    }
    let lo = hLarge / 1530, hi = lo * 40
    for (let n = 0; n < 24; n++) {
      const m = Math.sqrt(lo * hi)
      if (covers(m)) hi = m
      else lo = m
    }
    sEnd = hi
  }
  return { W, H, cx, cy, hSmall, hLarge, sEnd, dx }
}

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
const FORCE = Q?.get('intro') ?? null
const FREEZE = Q?.has('introT') ? Number(Q.get('introT')) : null // storyboard: hold the opening at this moment
const REDUCE = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function Intro() {
  const [on, setOn] = useState(FORCE !== '0')
  const veil = useRef<SVGRectElement>(null)
  const mSym = useRef<SVGPathElement>(null) // the symbol in the mask (the window)
  const faint = useRef<SVGPathElement>(null) // the faint mark before it opens
  const mE = useRef<SVGPathElement>(null) // the symbol's outline, filled: the window once the dark spaces clear
  const gLin = useRef<SVGLinearGradientElement>(null)

  useLayoutEffect(() => {
    const html = document.documentElement
    const pre = document.getElementById('intro-veil')
    if (!on) {
      pre?.remove()
      return
    }
    if (REDUCE) {
      const img = document.querySelector<HTMLImageElement>('.hz .hm-photo img')
      let done = false
      const lift = () => {
        if (done) return
        done = true
        if (!pre) return setOn(false)
        pre.style.transition = 'opacity .45s ease'
        pre.style.opacity = '0'
        setTimeout(() => (pre.remove(), setOn(false)), 500)
      }
      ;(img?.decode?.() ?? Promise.resolve()).catch(() => {}).then(lift)
      setTimeout(lift, 2500)
      return
    }
    html.classList.add('intro-on')
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    scrollTo(0, 0)
    pre?.remove()
    return () => html.classList.remove('intro-on')
  }, [on])

  useEffect(() => {
    if (!on || REDUCE) return
    const html = document.documentElement
    const stage = document.querySelector<HTMLElement>('.hz .hz-stage')
    let shape: LogoField | null = null // the symbol's fields, once made
    let g = geometry(stage, null)
    let raf = 0
    const t0 = performance.now()
    let gate = Infinity
    let ready = false
    let photoReady = false
    let alive = true
    let skipAt = -1
    let skipFrom = { s: 0, u: 0, field: F1 }
    let finaleDone = false
    let last = { s: 0, u: 0, field: F1 }

    const img = document.querySelector<HTMLImageElement>('.hz .hm-photo img')
    // the window opens once the photo is decoded and the symbol's fields are made
    const tryOpen = () => {
      if (ready || !photoReady || !shape || !alive) return
      ready = true
      g = geometry(stage, shape) // measure again now the photo has its real size
      gate = Math.max(T.gateMin, performance.now() - t0 + 100)
    }
    const markReady = () => {
      photoReady = true
      tryOpen()
    }
    if (img) (img.decode ? img.decode() : Promise.resolve()).then(markReady, markReady)
    else markReady()
    const failsafe = setTimeout(markReady, 3200)
    // the symbol's two distance fields, made once from its path, off the page's thread
    const applyField = async (f: LogoField) => {
      if (!alive) return
      shape = f
      mE.current!.setAttribute('d', f.pathE)
      clearAt(0)
      tryOpen()
    }
    const unit = innerWidth < 700 ? 3 : 2
    let worker: Worker | null = null
    const onPage = () => buildField(SYM_D, unit).then(applyField, () => end())
    try {
      worker = new Worker(new URL('./logoFieldWorker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e) => (e.data.ok ? applyField(e.data.f) : onPage(), worker?.terminate())
      worker.onerror = () => (onPage(), worker?.terminate())
      worker.postMessage({ d: SYM_D, unit })
    } catch {
      onPage()
    }
    const onResize = () => {
      g = geometry(stage, shape)
      if (FREEZE !== null) frame(0)
    }
    addEventListener('resize', onResize)

    const skip = (e: Event) => {
      if (e.type === 'wheel' || e.type === 'touchmove') e.preventDefault()
      e.stopPropagation()
      if (FREEZE !== null) return
      if (skipAt < 0 && ready) {
        skipAt = performance.now() - t0
        skipFrom = last
      }
    }
    const opts = { capture: true, passive: false } as AddEventListenerOptions
    const evs = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const
    evs.forEach((n) => addEventListener(n, skip, opts))

    const finale = () => {
      if (finaleDone || FREEZE !== null) return
      finaleDone = true
      html.classList.add('intro-in')
      html.classList.remove('intro-on')
      setTimeout(() => html.classList.remove('intro-in'), 2600)
    }
    const end = () => {
      if (stage) stage.style.translate = ''
      finale()
      setOn(false)
    }

    // place the symbol: its optical anchor on the centre, at height h
    const placeSym = (el: SVGPathElement, h: number) => {
      const s = h / 1530
      el.setAttribute('transform', `translate(${(g.cx - ANCHOR.x * s).toFixed(2)} ${(g.cy - ANCHOR.y * s).toFixed(2)}) scale(${s.toFixed(5)})`)
    }

    // the dark spaces clear from the top of the mark down, through a gradient as tall as the mark and then some,
    // eased at both ends (smootherstep), and leaning with the mark: no line or band can be seen, only the
    // photograph coming through, her face first
    const FEATHER = 1.1
    const clearAt = (u: number) => {
      const [x0, y0, x1, y1] = shape!.box
      const cx = (x0 + x1) / 2, lean = (x1 - x0) * 0.12
      const ax = cx + lean, ay = y0, bx = cx - lean, by = y1 // from the top of the mark to its foot
      const front = u * (1 + FEATHER)
      const gl = gLin.current!
      gl.setAttribute('x1', (ax + (bx - ax) * (front - FEATHER)).toFixed(2))
      gl.setAttribute('y1', (ay + (by - ay) * (front - FEATHER)).toFixed(2))
      gl.setAttribute('x2', (ax + (bx - ax) * front).toFixed(2))
      gl.setAttribute('y2', (ay + (by - ay) * front + 0.01).toFixed(2))
    }
    function frame(now: number) {
      const t = FREEZE ?? now - t0
      if (!ready && (FREEZE !== null || !shape)) {
        // until the fields are made (normally well inside the first second) the faint mark still comes in
        if (FREEZE === null && shape === null) {
          const markIn = eOut(seg(t, T.mark0, T.mark))
          placeSym(faint.current!, mix(g.hSmall * 0.97, g.hSmall, markIn))
          faint.current!.setAttribute('fill-opacity', (markIn * 0.24).toFixed(3))
        }
        raf = requestAnimationFrame(frame)
        return
      }
      const a = FREEZE !== null ? T.gateMin : gate // the mark opens
      const b = a + T.grow0 // it grows
      const c = b + T.grow + T.hold2 // it unfolds
      const d = c + T.unfold + T.hold3 // the silhouette grows to the screen
      const fullAt = d + T.full

      const markIn = eOut(seg(t, T.mark0, T.mark)) // 1 the faint mark
      let open = eFade(seg(t, a, T.fill)) // 2 the photograph fills it
      const grow = eGrow(seg(t, b, T.grow)) // 3 it grows, the field deepens
      const pu = seg(t, c, T.unfold)
      const unfold = eFade(pu) // 4 it unfolds, the field lifts
      let toFull = eGo(seg(t, d, T.full)) // 5 it grows to cover the screen

      // one curve drives the whole unfolding: the shape's blend, the field's colour, so the photograph
      // opens exactly as fast as the tone lifts (the blend's spans are set for an even pace of change)
      let u = unfold
      let field = pu <= 0 ? F1.map((v, i) => mix(v, F2[i], grow)) : F2.map((v, i) => mix(v, F3[i], u))
      // through its holds the window keeps drifting slightly larger, as the reference's shapes do
      const sLarge = (g.hLarge / 1530) * (1 + 0.035 * eOut(seg(t, b + T.grow, T.hold2 + T.unfold)) + 0.05 * eOut(seg(t, c, T.unfold + T.hold3)))
      let s = toFull > 0 ? Math.exp(mix(Math.log(sLarge), Math.log(g.sEnd), toFull)) : mix(g.hSmall / 1530, sLarge, grow)
      let faintOp = markIn * 0.24 * (1 - open)

      if (skipAt >= 0) {
        // fast-forward: whatever is open unfolds and grows to cover the screen
        const k = eFull(seg(t, skipAt, T.skip))
        const s0 = skipFrom.s > 0 ? skipFrom.s : g.hSmall / 1530
        s = Math.exp(mix(Math.log(s0), Math.log(g.sEnd), k))
        u = mix(skipFrom.u, 1, eOut(seg(t, skipAt, T.skip * 0.45))) // the dark spaces clear before the window grows large
        toFull = k
        open = 1
        faintOp = 0
        field = skipFrom.field
        if (t > skipAt + T.skip - T.finaleLead) finale()
        if (t >= skipAt + T.skip) return end()
      } else {
        if (t > fullAt - T.finaleLead) finale()
        if (t >= fullAt && FREEZE === null) return end()
      }
      last = { s, u, field }

      if (stage) stage.style.translate = `${(g.dx * (1 - toFull)).toFixed(2)}px 0`
      veil.current!.setAttribute('fill', css(field))
      placeSym(faint.current!, mix(g.hSmall * 0.97, g.hSmall, markIn))
      faint.current!.setAttribute('fill-opacity', faintOp.toFixed(3))
      // the window is all vector: the exact symbol, and over it the symbol's outline filled (E2), whose dark
      // spaces clear through a wide soft gradient, so no dark edge ever travels across the photograph
      const ax = mix(ANCHOR.x, ANCHOR_X_SIL, Math.max(u, toFull))
      const tr = `translate(${(g.cx - ax * s).toFixed(2)} ${(g.cy - ANCHOR.y * s).toFixed(2)}) scale(${s.toFixed(5)})`
      mSym.current!.setAttribute('transform', tr)
      mSym.current!.setAttribute('fill-opacity', open.toFixed(3))
      if (shape) {
        mE.current!.setAttribute('transform', tr)
        clearAt(u)
      }
      raf = requestAnimationFrame(frame) // a frozen storyboard frame keeps redrawing too
    }
    raf = requestAnimationFrame(frame)
    return () => {
      alive = false
      worker?.terminate()
      cancelAnimationFrame(raf)
      clearTimeout(failsafe)
      removeEventListener('resize', onResize)
      evs.forEach((n) => removeEventListener(n, skip, opts))
    }
  }, [on])

  if (!on || REDUCE) return null
  return (
    <div className="iw" aria-hidden>
      <svg className="iw-svg" width="100%" height="100%">
        <defs>
          <mask id="iw-m" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <rect width="100%" height="100%" fill="#fff" />
            <path ref={mSym} d={SYM_D} fillRule="evenodd" fill="#000" fillOpacity="0" />
            <path ref={mE} fill="url(#iw-gl)" />
          </mask>
          {/* smootherstep over eleven stops: the clearing has no band edge, only an even fall-off */}
          <linearGradient ref={gLin} id="iw-gl" gradientUnits="userSpaceOnUse" x1="0" y1="-2" x2="0" y2="-1">
            {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((o) => (
              <stop key={o} offset={o} stopColor="#000" stopOpacity={(1 - o * o * o * (o * (o * 6 - 15) + 10)).toFixed(4)} />
            ))}
          </linearGradient>
        </defs>
        <rect ref={veil} width="100%" height="100%" fill={css(F1)} mask="url(#iw-m)" />
        <path ref={faint} d={SYM_D} fillRule="evenodd" fill="#f3e9df" fillOpacity="0" />
      </svg>
    </div>
  )
}
