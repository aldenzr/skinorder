import { useEffect, useRef } from 'react'
import type { Product } from '../data/catalog'

/* ── Goo: glossy blobs of the current product's texture floating round the ring ──
   A small WebGL metaball shader. The blobs drift on an orbit just outside the
   ring, merge and split like real product, and splash out and swirl back together
   whenever the product changes. Gel and serum read as clear and glossy, cream and
   lotion as thick and opaque. No libraries; pauses off screen; a still frame
   when reduced motion is on; renders nothing if WebGL is unavailable. */

type Tex = Product['texture']
const LOOK: Record<Tex, { c: [number, number, number]; a: number; g: number }> = {
  gel: { c: [0.76, 0.93, 0.85], a: 0.5, g: 1 },
  serum: { c: [0.99, 0.88, 0.7], a: 0.42, g: 1 },
  liquid: { c: [0.84, 0.87, 0.96], a: 0.38, g: 1 },
  cream: { c: [0.99, 0.982, 0.972], a: 0.97, g: 0.55 },
  lotion: { c: [1, 0.925, 0.875], a: 0.95, g: 0.6 },
}

const N = 11
const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`
const FRAG = `precision highp float;
uniform vec2 uRes;uniform vec3 uB[${N}];uniform vec3 uCol;uniform float uA;uniform float uG;
float field(vec2 p,out vec2 g){float f=0.;g=vec2(0.);for(int i=0;i<${N};i++){vec2 d=p-uB[i].xy;float r2=uB[i].z*uB[i].z;float dd=dot(d,d)+1e-5;f+=r2/dd;g-=2.*r2*d/(dd*dd);}return f;}
void main(){
  vec2 p=(gl_FragCoord.xy/uRes)*2.-1.;
  vec2 g;float f=field(p,g);
  vec2 gs;float fs=field(p+vec2(-0.018,0.034),gs);
  float edge=smoothstep(0.9,1.1,f);
  float sh=smoothstep(0.55,1.25,fs)*0.075*(1.-edge);
  if(edge<=0.001){gl_FragColor=vec4(0.,0.,0.,sh);return;}
  vec2 gh=g/(f*f);
  vec3 n=normalize(vec3(-gh*0.16,1.));
  vec3 L=normalize(vec3(-0.45,0.6,0.85));
  float dif=clamp(dot(n,L),0.,1.);
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float spec=pow(clamp(dot(n,H),0.,1.),70.)*uG;
  float spec2=pow(clamp(dot(n,normalize(vec3(0.5,-0.3,1.))),0.,1.),18.)*0.12*uG;
  float fres=pow(1.-n.z,2.2);
  vec3 col=uCol*(0.74+0.32*dif)+vec3(spec+spec2)+fres*0.12;
  float a=edge*mix(uA,1.,clamp(spec*1.2+fres*0.5,0.,1.));
  gl_FragColor=vec4(col*a,a+sh*(1.-a));
}`

interface Blob {
  a: number // angle
  r: number // orbit radius (canvas units, ring ≈ 0.53)
  s: number // size
  w: number // angular speed
  ph: number // phase
  wob: number // radial wobble
}

function seed(): Blob[] {
  const out: Blob[] = []
  // seven big blobs hugging the ring, drifting at slightly different speeds so they meet and merge
  for (let i = 0; i < 7; i++) out.push({ a: (i / 7) * Math.PI * 2 + 0.3, r: 0.6, s: 0.06 + ((i * 37) % 5) * 0.008, w: 0.11 + (i % 3) * 0.035, ph: i * 1.7, wob: 0.05 })
  // four small droplets further out
  for (let i = 0; i < 4; i++) out.push({ a: (i / 4) * Math.PI * 2 + 1.1, r: 0.78 + (i % 2) * 0.08, s: 0.02 + (i % 3) * 0.007, w: -0.06 - (i % 2) * 0.03, ph: i * 2.3, wob: 0.035 })
  return out
}

export function Goo({ texture, pulse }: { texture: Tex; pulse: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const state = useRef({ tex: texture, pulseAt: -10, spin: 0, spinTo: 0, col: [...LOOK[texture].c], a: LOOK[texture].a, g: LOOK[texture].g })
  const first = useRef(true)

  // a product change: splash and swirl
  useEffect(() => {
    const s = state.current
    s.tex = texture
    if (first.current) {
      first.current = false
      return
    }
    s.pulseAt = performance.now() / 1000
    s.spinTo += 0.95
  }, [texture, pulse])

  useEffect(() => {
    const c = cv.current
    if (!c) return
    const gl = c.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true })
    if (!gl) return
    const sh = (type: number, src: string) => {
      const o = gl.createShader(type)!
      gl.shaderSource(o, src)
      gl.compileShader(o)
      return o
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const uRes = gl.getUniformLocation(prog, 'uRes')
    const uB = gl.getUniformLocation(prog, 'uB')
    const uCol = gl.getUniformLocation(prog, 'uCol')
    const uA = gl.getUniformLocation(prog, 'uA')
    const uG = gl.getUniformLocation(prog, 'uG')

    const blobs = seed()
    const arr = new Float32Array(N * 3)
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let visible = false
    let prev = performance.now() / 1000

    const size = () => {
      const dpr = Math.min(c.clientWidth < 700 ? 1.25 : 1.5, devicePixelRatio || 1)
      const w = Math.round(c.clientWidth * dpr)
      const h = Math.round(c.clientHeight * dpr)
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.uniform2f(uRes, w, h)
    }

    const draw = (now: number) => {
      const s = state.current
      const dt = Math.min(0.05, now - prev)
      prev = now
      // colour and look ease towards the current texture
      const L = LOOK[s.tex]
      const k = 1 - Math.exp(-dt * 3.2)
      for (let i = 0; i < 3; i++) s.col[i] = reduce ? L.c[i] : s.col[i] + (L.c[i] - s.col[i]) * k
      s.a += (L.a - s.a) * k
      s.g += (L.g - s.g) * k
      // the swirl: a soft spring towards the target turn
      s.spin = reduce ? s.spinTo : s.spin + (s.spinTo - s.spin) * (1 - Math.exp(-dt * 2.4))
      // the splash: a damped outward kick
      const st = now - s.pulseAt
      const splash = !reduce && st >= 0 && st < 3 ? Math.sin(st * 7) * Math.exp(-st / 0.42) : 0
      const squash = !reduce && st >= 0 && st < 3 ? Math.exp(-st / 0.3) : 0
      const t = reduce ? 0 : now
      blobs.forEach((b, i) => {
        const a = b.a + t * b.w + s.spin * (i < 7 ? 1 : -0.6)
        const r = b.r + Math.sin(t * 0.7 + b.ph) * b.wob + splash * (i < 7 ? 0.16 : 0.26)
        const bob = Math.sin(t * 0.9 + b.ph * 1.3) * 0.012
        arr[i * 3] = Math.cos(a) * r
        arr[i * 3 + 1] = Math.sin(a) * r + bob
        // blobs breathe, and pinch small for a moment as they splash
        arr[i * 3 + 2] = b.s * (1 + Math.sin(t * 1.1 + b.ph) * 0.12) * (1 - squash * 0.35)
      })
      gl.uniform3fv(uB, arr)
      gl.uniform3f(uCol, s.col[0], s.col[1], s.col[2])
      gl.uniform1f(uA, s.a)
      gl.uniform1f(uG, s.g)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    const loop = () => {
      draw(performance.now() / 1000)
      raf = requestAnimationFrame(loop)
    }
    size()
    draw(performance.now() / 1000)

    const ro = new ResizeObserver(() => {
      size()
      if (!visible || reduce) draw(performance.now() / 1000)
    })
    ro.observe(c)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      cancelAnimationFrame(raf)
      if (visible && !reduce) {
        prev = performance.now() / 1000
        raf = requestAnimationFrame(loop)
      }
    })
    io.observe(c)
    // with reduced motion, redraw only when the texture changes (no loop)
    const still = reduce ? setInterval(() => draw(performance.now() / 1000), 250) : 0
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      if (still) clearInterval(still)
      // free GPU objects; the context itself is kept so a remount (dev strict mode) can reuse it
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
    }
  }, [])

  return <canvas ref={cv} className="qy-goo" aria-hidden />
}
