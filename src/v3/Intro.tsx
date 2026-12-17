import { useEffect, useRef, useState } from 'react'
import manifest from '../data/images.json'
import { endIntro } from './introState'
import './intro.css'

/* ── Opening sequence ─────────────────────────────────────────
   After Grail's chapter-two card turn, with the paper card replaced by the real packaging.
   One product surface turns a full 360° about its vertical axis, five times, every row of it
   lagging the row above (the top leads, so the turn ripples down and the surface pinches into an
   hourglass). While it faces away it shows its brand's colour and becomes the next brand:
   KraveBeauty → BYOMA → Dr.Jart+ → Supergoop! → Paula's Choice. Behind it, near-black ink
   gives way to the hero's warm white. The last turn carries the product onto her palm, exactly
   where the hero holds it, and the page takes over. Plain WebGL2, no libraries. */

type Entry = { w: number; h: number; widths: number[] }
const M = manifest as Record<string, Entry>

// the chain, and each product's own colour for its back (sampled from the packaging)
const CHAIN = [
  { k: 'p/krave-cleanser', c: [176, 212, 66] },
  { k: 'p/byoma-serum', c: [96, 142, 204] },
  { k: 'p/drjart-cicapair', c: [10, 104, 70] },
  { k: 'p/supergoop-unseen', c: [250, 214, 20] },
  { k: 'p/pc-bha', c: [58, 58, 63] },
] as const
// the backdrop's tint for each brand: the same hue, softened so the product still reads against it
const HAZE = [
  [200, 224, 118],
  [154, 186, 232],
  [128, 186, 156],
  [250, 226, 118],
  [204, 200, 214],
].map((c) => c.map((v) => v / 255))
const PEACH = [246, 214, 196].map((v) => v / 255) // the hero's circle, where the haze settles

// timeline in seconds, every span is [start, duration]. Each turn is a full 360°; the last one travels onto the palm.
const TURNS: [number, number][] = [
  [0.5, 0.8],
  [1.3, 0.8],
  [2.1, 0.82],
  [2.92, 0.84],
  [3.76, 0.9], // the last turn finishes above her palm, so nothing is still twisting as it lands
]
const APPEAR: [number, number] = [0.05, 0.6]
const FLOOD: [number, number] = [0.4, 1.3]
const LAND: [number, number] = [3.62, 1.75]
const HAND_AT = 4.0
const SET = LAND[0] + LAND[1] // at rest on her palm: the page's own product fades in underneath
const END = SET + 0.3
const DELAY = 0.2 // how far the top row leads the bottom one

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const prog = (t: number, [s, d]: [number, number]) => clamp((t - s) / d)
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const out3 = (x: number) => 1 - (1 - x) ** 3
// in-out with a longer, softer arrival than departure
// smootherstep on a skewed clock: the travel peaks early and the last stretch onto the palm is long and soft
const land = (x: number) => {
  const u = x ** 0.7
  return u * u * u * (u * (u * 6 - 15) + 10)
}
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/* ───────────── shaders ───────────── */

const PROD_VS = `#version 300 es
in vec2 aPos;
uniform vec2 uRes, uCenter, uBox;
uniform float uFlip, uBend, uTilt, uD, uDelay;
out vec2 vUv;
out float vShade;
void main() {
  vec3 p = vec3(aPos.x * uBox.x, aPos.y * uBox.y, 0.0);
  float yN = aPos.y + 0.5;                       // 0 bottom .. 1 top
  float hx = uBox.x * 0.5, hy = uBox.y * 0.5;
  // a slight curl of the side edges, only while turning (uBend is 0 at rest)
  p.z -= uBend * p.x * p.x / hx;
  p.z -= uBend * 0.35 * p.y * p.y / hy;
  // each row turns a full 360°, the top leading the bottom
  float rp = clamp((uFlip - (1.0 - yN) * uDelay) / (1.0 - uDelay), 0.0, 1.0);
  float a = rp * 6.2831853;
  float s = sin(a), c = cos(a);
  vec3 q = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
  vShade = abs(c);
  float ts = sin(uTilt), tc = cos(uTilt);
  q.xy = vec2(q.x * tc - q.y * ts, q.x * ts + q.y * tc);
  float w = (uD - q.z) / uD;                     // perspective about the product's own centre
  vec2 px = uCenter + vec2(q.x, -q.y) / w;
  vec2 ndc = (px / uRes) * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, clamp(-q.z / 4000.0, -1.0, 1.0), 1.0);
  vUv = vec2(aPos.x + 0.5, 1.0 - yN);
}`

const PROD_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in float vShade;
uniform sampler2D uA, uB;
uniform float uAspA, uAspB, uBoxAsp, uMix, uSmear, uAlpha;
uniform vec3 uColA, uColB;
out vec4 o;
vec2 fit(vec2 uv, float asp) { return vec2((uv.x - 0.5) * uBoxAsp / asp + 0.5, uv.y); }
vec4 tap(sampler2D t, vec2 q) {
  if (q.x < 0.0 || q.x > 1.0) return vec4(0.0);
  return texture(t, q);
}
vec4 smear(sampler2D t, float asp) {
  vec2 q = fit(vUv, asp);
  if (uSmear < 0.0008) return tap(t, q);
  vec4 acc = vec4(0.0); float tot = 0.0;
  for (int i = 0; i < 7; i++) {
    float k = float(i) / 6.0 - 0.5;
    float w = 1.0 - abs(k) * 1.3;
    acc += tap(t, q + vec2(k * uSmear, 0.0)) * w; tot += w;
  }
  return acc / tot;
}
void main() {
  if (!gl_FrontFacing) {
    // the back: the product's silhouette in its brand's colour
    float a = mix(tap(uA, fit(vUv, uAspA)).a, tap(uB, fit(vUv, uAspB)).a, uMix);
    vec3 col = mix(uColA, uColB, uMix);
    col *= (0.8 + 0.2 * vShade) * mix(1.06, 0.88, vUv.y);
    col += pow(vShade, 6.0) * 0.07;                // a soft sheen as it faces the light
    a *= uAlpha;
    if (a < 0.004) discard;
    o = vec4(col * a, a);
    return;
  }
  vec4 f = mix(smear(uA, uAspA), smear(uB, uAspB), uMix);
  f.rgb *= mix(0.66, 1.0, vShade);
  f *= uAlpha;
  if (f.a < 0.004) discard;
  o = f;
}`

const FULL_VS = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`

// ink that gives way to a living haze: a blot with a wild, ragged edge that calms as it fills.
// Behind it a slow, cloudy field (after Grail's backdrop) carries the colour of the brand in turn,
// with a soft glow behind the product and a fine grain; it fades out as the product lands.
const FLOOD_FS = `#version 300 es
precision highp float;
uniform vec2 uRes, uOrigin;
uniform float uP, uT, uHaze;
uniform vec3 uTint;
out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
void main() {
  float m = max(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - uOrigin) / m;
  float d = length(p);
  vec2 dir = p / max(d, 1e-4);
  float lobe = fbm(dir * 1.7 + 3.7 + uT * 0.04);
  float fine = fbm(p * 9.0 + uT * 0.15);
  float reach = uP * 1.25 - 0.03;
  float settle = 1.0 - smoothstep(0.5, 1.0, uP);
  float edge = clamp(d * 2.2, 0.0, 1.0);
  float cov = (reach - d) + ((lobe - 0.5) * 0.6 + (fine - 0.5) * 0.24) * max(reach, 0.0) * settle * edge;
  float inside = smoothstep(-0.006, 0.006, cov);
  // the cloud: domain-warped noise that drifts slowly
  vec2 q = p * 1.7;
  vec2 w = vec2(fbm(q + vec2(0.0, uT * 0.07)), fbm(q + vec2(5.2, 1.3) - uT * 0.06));
  float cl = fbm(q + w * 1.5 + vec2(uT * 0.035, -uT * 0.025));
  float glow = exp(-d * d * 7.0);
  float grain = (h(floor(gl_FragCoord.xy) + fract(uT * 6.0) * 91.0) - 0.5) * 0.022;
  // the dark: ink, lit faintly from behind the product in its brand's colour
  vec3 ink = vec3(0.066, 0.062, 0.072) + (fbm(p * 3.0 + uT * 0.03) - 0.5) * 0.035;
  ink += uTint * glow * (0.1 + cl * 0.16) + grain * 0.5;
  // the light: the brand's colour as a soft cloud on warm white
  vec3 paper = vec3(0.99, 0.975, 0.962);
  float amt = clamp(0.3 + (cl - 0.5) * 1.5 + glow * 0.32, 0.0, 1.0);
  vec3 haze = mix(paper, uTint, amt) + grain;
  float ha = uHaze * mix(0.82, 0.96, glow);
  float band = (1.0 - smoothstep(0.0, 0.22, cov)) * (1.0 - smoothstep(0.55, 1.0, uP));
  vec3 warm = vec3(0.985, 0.85, 0.77);
  float ia = max(ha, band * 0.85);
  vec3 ic = mix(haze, warm, band * (1.0 - ha * 0.7));
  float a = mix(1.0, ia, inside);
  o = vec4(mix(ink, ic * ia, inside), a);
}`

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader')
    return s
  }
  const p = gl.createProgram()!
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs))
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link')
  return p
}

const load = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.decoding = 'async'
    i.onload = () => i.decode().then(() => res(i), () => res(i))
    i.onerror = rej
    i.src = src
  })

/* ───────────── component ───────────── */

export function Intro() {
  const [gone, setGone] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const flood = useRef<HTMLCanvasElement>(null)
  const prod = useRef<HTMLCanvasElement>(null)
  const nums = useRef<HTMLDivElement>(null)
  const skipRef = useRef<() => void>(() => {})

  useEffect(() => {
    const el = root.current!
    let raf = 0
    let finished = false
    const lose: (() => void)[] = []
    const timers: number[] = []

    // hand the page back; fade the overlay, then remove it
    const finish = (fast: boolean) => {
      if (finished) return
      finished = true
      cancelAnimationFrame(raf)
      endIntro()
      el.classList.add(fast ? 'is-skip' : 'is-out')
      timers.push(
        window.setTimeout(() => {
          lose.forEach((f) => f())
          setGone(true)
        }, fast ? 520 : 620),
      )
    }
    skipRef.current = () => finish(true)

    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && finish(true)
    const onWheel = () => finish(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchmove', onWheel, { passive: true })

    const mobile = innerWidth < 800
    const base = `${import.meta.env.BASE_URL}img/`
    const giveUp = window.setTimeout(() => finish(true), 1600) // slow network: never make anyone wait

    let gl: WebGL2RenderingContext | null = null
    let fl: WebGL2RenderingContext | null = null
    try {
      gl = prod.current!.getContext('webgl2', { premultipliedAlpha: true, antialias: true, alpha: true })
      fl = flood.current!.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true })
    } catch {
      /* handled below */
    }
    if (!gl || !fl) {
      finish(true)
      return
    }
    for (const c of [gl, fl]) {
      const ext = c.getExtension('WEBGL_lose_context')
      if (ext) lose.push(() => ext.loseContext())
    }

    Promise.all(CHAIN.map((p) => load(`${base}${p.k}-400.webp`)))
      .then((imgs) => {
        if (finished) return
        window.clearTimeout(giveUp)
        start(gl!, fl!, imgs)
      })
      .catch(() => finish(true))

    function start(gl: WebGL2RenderingContext, fl: WebGL2RenderingContext, imgs: HTMLImageElement[]) {
      let P: WebGLProgram, F: WebGLProgram
      try {
        P = program(gl, PROD_VS, PROD_FS)
        F = program(fl, FULL_VS, FLOOD_FS)
      } catch {
        finish(true)
        return
      }

      // product surface: a fine grid, many rows so the ripple pinches smoothly
      const COLS = 16
      const ROWS = 72
      const verts: number[] = []
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const x0 = c / COLS - 0.5
          const x1 = (c + 1) / COLS - 0.5
          const y0 = r / ROWS - 0.5
          const y1 = (r + 1) / ROWS - 0.5
          verts.push(x0, y0, x1, y0, x1, y1, x0, y0, x1, y1, x0, y1)
        }
      gl.useProgram(P)
      const vb = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, vb)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW)
      const aPos = gl.getAttribLocation(P, 'aPos')
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
      const count = verts.length / 2

      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      const tex = imgs.map((im) => {
        const t = gl.createTexture()!
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        return t
      })
      const asp = CHAIN.map((p) => M[p.k].w / M[p.k].h)
      const BOX_ASP = Math.max(...asp) * 1.04
      const col = CHAIN.map((p) => p.c.map((v) => v / 255) as [number, number, number])

      const U = (n: string) => gl.getUniformLocation(P, n)
      const u = {
        res: U('uRes'), center: U('uCenter'), box: U('uBox'), flip: U('uFlip'), bend: U('uBend'), tilt: U('uTilt'), d: U('uD'), delay: U('uDelay'),
        a: U('uA'), b: U('uB'), aspA: U('uAspA'), aspB: U('uAspB'), boxAsp: U('uBoxAsp'), mix: U('uMix'), smear: U('uSmear'), alpha: U('uAlpha'), colA: U('uColA'), colB: U('uColB'),
      }
      gl.uniform1i(u.a, 0)
      gl.uniform1i(u.b, 1)
      gl.uniform1f(u.delay, DELAY)
      gl.uniform1f(u.boxAsp, BOX_ASP)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

      fl.useProgram(F)
      const fb = fl.createBuffer()
      fl.bindBuffer(fl.ARRAY_BUFFER, fb)
      fl.bufferData(fl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), fl.STATIC_DRAW)
      const fPos = fl.getAttribLocation(F, 'aPos')
      fl.enableVertexAttribArray(fPos)
      fl.vertexAttribPointer(fPos, 2, fl.FLOAT, false, 0, 0)
      const FU = (n: string) => fl.getUniformLocation(F, n)
      const fu = { res: FU('uRes'), origin: FU('uOrigin'), p: FU('uP'), t: FU('uT'), haze: FU('uHaze'), tint: FU('uTint') }

      // where the hero holds the product: the drawn (contain, bottom-aligned) box of its image
      const target = () => {
        const img = document.querySelector<HTMLImageElement>('.hx-bob img')
        if (!img) return null
        const r = img.getBoundingClientRect()
        const a = asp[CHAIN.length - 1]
        const h = Math.min(r.height, r.width / a)
        return { x: r.left + r.width / 2, y: r.bottom - h / 2, h }
      }
      let tgt = target()

      const dprP = Math.min(devicePixelRatio || 1, mobile ? 2 : 2)
      const dprF = mobile ? 0.5 : 0.6
      let W = 0
      let H = 0
      const size = () => {
        W = innerWidth
        H = innerHeight
        prod.current!.width = Math.round(W * dprP)
        prod.current!.height = Math.round(H * dprP)
        flood.current!.width = Math.round(W * dprF)
        flood.current!.height = Math.round(H * dprF)
        tgt = target() ?? tgt
      }
      size()
      const onResize = () => size()
      window.addEventListener('resize', onResize)
      lose.push(() => window.removeEventListener('resize', onResize))

      let t = 0
      let last = performance.now()
      let prevF = 0
      let slow = 0
      let frames = 0
      let landed = false
      el.classList.add('is-run')

      const frame = (now: number) => {
        if (finished) return
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        // a device that can't keep up gets the page instead of a stuttering film
        if (frames < 24) {
          frames++
          if (dt > 0.045) slow++
          if (frames === 24 && slow > 12) return finish(true)
        }
        t += dt

        // which turn, and how far through it
        let k = 0
        let f = 0
        for (let i = 0; i < TURNS.length; i++) {
          if (t >= TURNS[i][0]) {
            k = i
            f = inOut(prog(t, TURNS[i]))
          }
        }
        const total = k + f
        const speed = Math.abs(total - prevF) / Math.max(dt, 1e-3)
        prevF = total
        const A = k
        const B = Math.min(k + 1, CHAIN.length - 1)
        const mixAB = f >= 1 ? 1 : smooth(0.42, 0.58, f)
        const ia = f >= 1 ? B : A

        // stage: centre of the screen, drifting toward her hand as the chain goes on
        const stageH = Math.min(H * (mobile ? 0.4 : 0.5), W * (mobile ? 0.95 : 0.6))
        const cx0 = W / 2
        const cy0 = H * (mobile ? 0.46 : 0.5)
        const T = tgt ?? { x: W * 0.6, y: H * 0.62, h: stageH * 0.6 }
        const drift = smooth(0.5, LAND[0], t) * 0.18
        const l = land(prog(t, LAND))
        const cx = mix(mix(cx0, T.x, drift), T.x, l)
        const cy = mix(mix(cy0, T.y, drift), T.y, l) + Math.sin(t * 1.6) * 5 * (1 - l)
        const boxH = mix(stageH * mix(0.94, 1, out3(prog(t, APPEAR))), T.h, l)
        const turning = f > 0 && f < 1
        const bend = turning ? 0.07 * Math.sin(Math.PI * f) * (1 - l * 0.6) : 0
        const tilt = (turning ? Math.sin(2 * Math.PI * f) * 0.05 : 0) * (1 - l)

        gl.viewport(0, 0, prod.current!.width, prod.current!.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.useProgram(P)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, tex[f >= 1 ? ia : A])
        gl.activeTexture(gl.TEXTURE1)
        gl.bindTexture(gl.TEXTURE_2D, tex[B])
        gl.uniform2f(u.res, W, H)
        gl.uniform2f(u.center, cx, cy)
        gl.uniform2f(u.box, boxH * BOX_ASP, boxH)
        gl.uniform1f(u.flip, f >= 1 ? 0 : f)
        gl.uniform1f(u.bend, bend)
        gl.uniform1f(u.tilt, tilt)
        gl.uniform1f(u.d, Math.max(W, H) * 1.1)
        gl.uniform1f(u.aspA, asp[f >= 1 ? ia : A])
        gl.uniform1f(u.aspB, asp[B])
        gl.uniform1f(u.mix, f >= 1 ? 0 : mixAB)
        gl.uniform1f(u.smear, Math.min(0.028, speed * 0.0075) * (1 - l * 0.8))
        gl.uniform1f(u.alpha, out3(prog(t, APPEAR)))
        gl.uniform3fv(u.colA, col[f >= 1 ? ia : A])
        gl.uniform3fv(u.colB, col[B])
        gl.drawArrays(gl.TRIANGLES, 0, count)

        // ink → warm white, opening out from behind the product
        const fp = inOut(prog(t, FLOOD))
        fl.viewport(0, 0, flood.current!.width, flood.current!.height)
        fl.useProgram(F)
        fl.uniform2f(fu.res, flood.current!.width, flood.current!.height)
        fl.uniform2f(fu.origin, cx * dprF, (H - cy) * dprF)
        fl.uniform1f(fu.p, fp)
        fl.uniform1f(fu.t, t)
        // the haze follows the turns, then settles to the hero's peach and clears as the product lands
        const hk = smooth(0.15, 0.85, f)
        const settle = smooth(LAND[0], HAND_AT + 0.2, t)
        const tint = [0, 1, 2].map((i) => mix(mix(HAZE[A][i], HAZE[B][i], hk), PEACH[i], settle))
        const haze = smooth(FLOOD[0] + 0.2, FLOOD[0] + FLOOD[1], t) * (1 - smooth(LAND[0] + 0.15, HAND_AT + 0.45, t))
        fl.uniform1f(fu.haze, haze)
        fl.uniform3f(fu.tint, tint[0], tint[1], tint[2])
        fl.clearColor(0, 0, 0, 0)
        fl.clear(fl.COLOR_BUFFER_BIT)
        if (fp < 1 || haze > 0.002) fl.drawArrays(fl.TRIANGLE_STRIP, 0, 4)
        if (t > 0.05) el.classList.add('is-drawn')
        el.classList.toggle('is-light', fp > 0.55)

        // the four step numbers: in on the dark, out as the product heads for her hand
        const nIn = out3(prog(t, [0.4, 0.9]))
        const nOut = smooth(3.55, 4.25, t)
        const ne = nums.current!
        ne.style.opacity = String(nIn * (1 - nOut))
        ne.style.transform = `translate3d(0, ${(1 - nIn) * 18 - t * 4}px, 0) scale(${mix(1.06, 1, nIn)})`
        ne.style.filter = `blur(${(1 - nIn) * 10 + nOut * 6}px)`

        // her hand and arm come into focus as the product arrives
        if (t >= HAND_AT && !landed) {
          landed = true
          tgt = target() ?? tgt
          document.documentElement.classList.add('intro-land')
        }
        // her palm's contact shadow gathers as the product comes down onto it (0 well above, 1 at rest)
        document.documentElement.style.setProperty('--io-land', smooth(0.7, 1, l).toFixed(3))
        if (t >= SET) document.documentElement.classList.add('intro-set')
        if (t >= END) return finish(false)
        raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame((n) => {
        last = n
        frame(n)
      })
    }

    return () => {
      finished = true
      cancelAnimationFrame(raf)
      timers.forEach((x) => window.clearTimeout(x))
      window.clearTimeout(giveUp)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchmove', onWheel)
    }
  }, [])

  if (gone) return null
  return (
    <div className="io" ref={root} onPointerDown={() => skipRef.current()}>
      <canvas className="io-flood" ref={flood} aria-hidden="true" />
      <div className="io-nums" ref={nums} aria-hidden="true">
        <span>1</span>
        <i>·</i>
        <span>2</span>
        <i>·</i>
        <span>3</span>
        <i>·</i>
        <span>4</span>
      </div>
      <canvas className="io-prod" ref={prod} aria-hidden="true" />
      <button
        type="button"
        className="io-skip"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => skipRef.current()}
      >
        Skip intro
      </button>
    </div>
  )
}
