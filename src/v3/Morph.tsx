import { useEffect, useRef, useState } from 'react'
import manifest from '../data/images.json'
import { Img } from '../lib/Img'

/* ── Morph: each product rebuilt from its own colours ─────────
   Every product cutout is sampled into ~7,000 coloured particles. When the
   product changes, the sharp photo hands over to its particles, which break into
   a turning vortex and re-form as the next product; the sharp photo then takes
   back over. On first view the product assembles out of a scattered cloud.
   WebGL points, no libraries. The loop only runs during a morph. With reduced
   motion or no WebGL, the photos simply crossfade. */

const M = 7000
const DUR = 1.9 // seconds per morph
type Entry = { w: number; h: number; widths: number[] }
const MAN = manifest as Record<string, Entry>

interface Sample {
  uv: Float32Array // M × (u, v) in the image, 0..1
  col: Float32Array // M × rgb
  fill: number // opaque share of the image
  aspect: number // w / h
}

const VERT = `attribute vec2 aA;attribute vec2 aB;attribute vec3 cA;attribute vec3 cB;attribute float r;
uniform float uP;uniform float uT;uniform float uAsp;uniform float uSize;
varying vec3 vC;varying float vM;
void main(){
  float d=r*0.35;
  float e=clamp((uP-d)/0.65,0.,1.);
  e=e<.5?4.*e*e*e:1.-pow(-2.*e+2.,3.)/2.;
  vec2 p=mix(aA,aB,e);
  float m=sin(e*3.14159);
  vec2 q=p;q.x*=uAsp;
  float ang=m*(2.1+r*2.6);
  q=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*q;
  q*=1.+m*(0.22+0.55*fract(r*7.13));
  q.x/=uAsp;
  p=q+m*0.035*vec2(sin(uT*3.1+r*40.),cos(uT*2.7+r*31.));
  gl_Position=vec4(p,0.,1.);
  gl_PointSize=uSize*(1.+m*1.3*fract(r*3.7));
  vC=mix(cA,cB,e);vM=m;
}`
const FRAG = `precision mediump float;varying vec3 vC;varying float vM;
void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.28,d);vec3 c=vC+vM*0.12;gl_FragColor=vec4(c*a,a);}`

function url(k: string) {
  const e = MAN[k]
  const w = e.widths.find((x) => x >= 400) ?? e.widths[e.widths.length - 1]
  return `${import.meta.env.BASE_URL}img/${k}-${w}.webp`
}

function sample(img: HTMLImageElement): Sample {
  const H = 260
  const W = Math.max(1, Math.round((H * img.naturalWidth) / img.naturalHeight))
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const cx = cv.getContext('2d', { willReadFrequently: true })!
  cx.drawImage(img, 0, 0, W, H)
  const d = cx.getImageData(0, 0, W, H).data
  const idx: number[] = []
  for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 140) idx.push(i)
  const uv = new Float32Array(M * 2)
  const col = new Float32Array(M * 3)
  for (let j = 0; j < M; j++) {
    const i = idx.length ? idx[Math.floor(Math.random() * idx.length)] : 0
    const x = i % W
    const y = Math.floor(i / W)
    uv[j * 2] = (x + Math.random()) / W
    uv[j * 2 + 1] = (y + Math.random()) / H
    col[j * 3] = d[i * 4] / 255
    col[j * 3 + 1] = d[i * 4 + 1] / 255
    col[j * 3 + 2] = d[i * 4 + 2] / 255
  }
  return { uv, col, fill: idx.length / (W * H), aspect: W / H }
}

export function Morph({ keys, index }: { keys: string[]; index: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  // which sharp photo is showing (-1: none, the particles are on screen)
  const [shown, setShown] = useState(-1)
  const [live, setLive] = useState(false) // canvas visible
  const api = useRef<{ go: (i: number) => void } | null>(null)
  const want = useRef(index)

  useEffect(() => {
    want.current = index
    api.current?.go(index)
  }, [index])

  useEffect(() => {
    const c = cv.current
    const b = box.current
    if (!c || !b) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const gl = reduce ? null : c.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true })
    // plain crossfade fallback
    if (!gl) {
      setShown(want.current)
      api.current = { go: (i) => setShown(i) }
      return
    }
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!
      gl.shaderSource(o, s)
      gl.compileShader(o)
      return o
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setShown(want.current)
      api.current = { go: (i) => setShown(i) }
      return
    }
    gl.useProgram(prog)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    const STRIDE = 11
    const data = new Float32Array(M * STRIDE)
    const rnd = new Float32Array(M).map(() => Math.random())
    const attr = (name: string, size: number, off: number) => {
      const l = gl.getAttribLocation(prog, name)
      gl.enableVertexAttribArray(l)
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, STRIDE * 4, off * 4)
    }
    attr('aA', 2, 0)
    attr('aB', 2, 2)
    attr('cA', 3, 4)
    attr('cB', 3, 7)
    attr('r', 1, 10)
    const uP = gl.getUniformLocation(prog, 'uP')
    const uT = gl.getUniformLocation(prog, 'uT')
    const uAsp = gl.getUniformLocation(prog, 'uAsp')
    const uSize = gl.getUniformLocation(prog, 'uSize')

    const samples: (Sample | null)[] = keys.map(() => null)
    const loading: Promise<Sample>[] = keys.map(
      (k, i) =>
        new Promise((res) => {
          const im = new Image()
          im.decoding = 'async'
          im.onload = () => {
            samples[i] = sample(im)
            res(samples[i]!)
          }
          im.onerror = () => res({ uv: new Float32Array(M * 2), col: new Float32Array(M * 3), fill: 0.3, aspect: 0.4 })
          im.src = url(k)
        }),
    )

    let cur = -1 // product the particles currently form (-1: the opening cloud)
    let raf = 0
    let t0 = 0
    let busy = false
    let next: number | null = null
    let disposed = false
    let pos: Float32Array = new Float32Array(M * 2) // last target positions, clip space
    let colr: Float32Array = new Float32Array(M * 3)

    const fit = () => {
      const dpr = Math.min(1.5, devicePixelRatio || 1)
      const w = Math.round(c.clientWidth * dpr)
      const h = Math.round(c.clientHeight * dpr)
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
      gl.viewport(0, 0, w, h)
      return dpr
    }

    // where product i's particles sit, in clip space, from the live layout
    const target = (s: Sample) => {
      const cr = c.getBoundingClientRect()
      const br = b.getBoundingClientRect()
      const sc = Math.min(br.width / s.aspect, br.height) // drawn height (object-fit: contain)
      const dh = sc
      const dw = sc * s.aspect
      const x0 = br.left - cr.left + (br.width - dw) / 2
      const y0 = br.top - cr.top + (br.height - dh) / 2
      const out = new Float32Array(M * 2)
      for (let j = 0; j < M; j++) {
        const px = x0 + s.uv[j * 2] * dw
        const py = y0 + s.uv[j * 2 + 1] * dh
        out[j * 2] = (px / cr.width) * 2 - 1
        out[j * 2 + 1] = 1 - (py / cr.height) * 2
      }
      return { xy: out, area: dw * dh * s.fill }
    }

    const start = async (i: number) => {
      busy = true
      const s = samples[i] ?? (await loading[i])
      if (disposed) return
      const dpr = fit()
      const T = target(s)
      if (cur === -1) {
        // the opening: a loose cloud in the product's own colours
        for (let j = 0; j < M; j++) {
          const a = Math.random() * Math.PI * 2
          const rr = 0.35 + Math.random() * 0.6
          pos[j * 2] = Math.cos(a) * rr
          pos[j * 2 + 1] = Math.sin(a) * rr
          colr[j * 3] = s.col[j * 3]
          colr[j * 3 + 1] = s.col[j * 3 + 1]
          colr[j * 3 + 2] = s.col[j * 3 + 2]
        }
      }
      for (let j = 0; j < M; j++) {
        const o = j * STRIDE
        data[o] = pos[j * 2]
        data[o + 1] = pos[j * 2 + 1]
        data[o + 2] = T.xy[j * 2]
        data[o + 3] = T.xy[j * 2 + 1]
        data[o + 4] = colr[j * 3]
        data[o + 5] = colr[j * 3 + 1]
        data[o + 6] = colr[j * 3 + 2]
        data[o + 7] = s.col[j * 3]
        data[o + 8] = s.col[j * 3 + 1]
        data[o + 9] = s.col[j * 3 + 2]
        data[o + 10] = rnd[j]
      }
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
      gl.uniform1f(uAsp, c.width / c.height)
      // dots sized so the shape reads as solid at rest
      gl.uniform1f(uSize, Math.max(1.5, Math.sqrt(T.area / M) * 1.7 * dpr))
      pos = T.xy
      colr = s.col
      cur = i
      setLive(true)
      setShown(-1)
      t0 = performance.now()
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(frame)
    }

    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / 1000 / DUR)
      gl.uniform1f(uP, p)
      gl.uniform1f(uT, now / 1000)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.POINTS, 0, M)
      if (p < 1) {
        raf = requestAnimationFrame(frame)
        return
      }
      // settled: the sharp photo takes over, then the canvas steps back
      setShown(cur)
      busy = false
      setTimeout(() => {
        if (!busy) setLive(false)
      }, 420)
      if (next !== null && next !== cur) {
        const n = next
        next = null
        start(n)
      } else next = null
    }

    let seen = false
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || seen) return
        seen = true
        start(want.current)
      },
      { threshold: 0.35 },
    )
    io.observe(b)
    api.current = {
      go: (i) => {
        if (!seen) return
        if (busy) next = i
        else if (i !== cur) start(i)
      },
    }
    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
    }
    // keys are a fixed list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <canvas ref={cv} className={'qy-morph' + (live ? ' is-live' : '')} aria-hidden />
      <div ref={box} className="qy-prod">
        {keys.map((k, i) => (
          <div key={k} className={'qy-shot' + (i === shown ? ' is-on' : '')}>
            <Img k={k} sizes="(max-width: 800px) 40vw, 260px" alt="" loading="eager" />
          </div>
        ))}
      </div>
    </>
  )
}
