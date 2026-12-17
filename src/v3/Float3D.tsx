import { useEffect, useRef } from 'react'
import manifest from '../data/images.json'

/* ── Float3D: the eight products on a slow 3D orbit ─────────
   All eight cutouts ride a tilted ring round the texture disc. The active one
   sits large at the front, the others shrink and fade as they swing round the
   back, passing behind the disc. When the product changes the whole ring turns
   (one smooth ease, no springs) and carries the next one forward.
   Each product is a small 3D object: the photo, a few darker copies stepped back
   in depth for thickness, and a gloss that slides across as it turns. Everything
   floats on its own slow sine. Nothing follows the pointer. One rAF loop writes
   transforms only, and only while the section is on screen. */

type Entry = { w: number; h: number; widths: number[] }
const MAN = manifest as Record<string, Entry>
const src = (k: string) => {
  const e = MAN[k]
  return `${import.meta.env.BASE_URL}img/${k}-${e.widths[e.widths.length - 1]}.webp`
}

const LAYERS = 6 // depth copies behind the face
const TURN = 1500 // ms for a one-step turn
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

export function Float3D({ keys, index, onPick }: { keys: string[]; index: number; onPick: (n: number) => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLDivElement | null)[]>([])
  const shadow = useRef<HTMLSpanElement>(null)
  const want = useRef(index)
  want.current = index

  useEffect(() => {
    const st = stage.current
    if (!st) return
    const N = keys.length
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    // the ring starts three places back and turns in on first view
    let to = want.current
    let from = reduce ? to : to - 3
    let pos = from
    let t0 = -1
    let dur = reduce ? 0 : 2400
    let born = -1
    let raf = 0
    let on = false

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (born < 0) born = t0 = now
      const T = now / 1000
      // retarget along the shortest way round
      const d = ((((want.current - to) % N) + N + N / 2) % N) - N / 2
      if (d !== 0) {
        from = pos
        to += d
        t0 = now
        dur = reduce ? 0 : TURN * Math.min(1.7, 0.75 + 0.25 * Math.abs(to - from))
      }
      const k = dur ? clamp((now - t0) / dur) : 1
      pos = from + (to - from) * ease(k)
      const turning = Math.sin(Math.PI * k) // 0 at rest, 1 mid-turn
      const ent = reduce ? 1 : clamp((now - born) / 1600)

      const D = st.clientWidth
      const R = D / 2
      const Rx = Math.max(R * 0.8, Math.min(R * 1.2, innerWidth / 2 - D * 0.1 - 16))
      const still = reduce ? 0 : 1

      for (let n = 0; n < N; n++) {
        const el = items.current[n]
        if (!el) continue
        const th = ((n - pos) * 2 * Math.PI) / N
        const c = Math.cos(th)
        const s = Math.sin(th)
        const f = (c + 1) / 2 // 1 front, 0 back
        const e = ease(clamp(ent * 1.5 - n * 0.06))
        const bob = Math.sin(T * 0.8 + n * 1.7) * D * 0.014 * still
        const x = s * Rx
        const y = -D * (0.105 * f + 0.2 * (1 - f)) + bob + (1 - e) * D * 0.3
        const sc = 0.18 + 0.82 * Math.pow(f, 8)
        const ry = -s * 38 + Math.sin(T * 0.45 + n) * 9 * still
        const rz = Math.sin(T * 0.6 + n * 2.1) * 1.6 * (1 - f * 0.5) * still
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(4)})`
        el.style.opacity = ((0.12 + 0.88 * Math.pow(f, 3)) * e).toFixed(3)
        el.style.zIndex = String(c < -0.15 ? 1 : 3 + Math.round(f * 20))
        el.style.pointerEvents = f > 0.3 && n !== ((want.current % N) + N) % N ? 'auto' : 'none'
        const body = el.firstElementChild as HTMLElement
        body.style.transform = `rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`
        const gloss = body.lastElementChild as HTMLElement
        gloss.style.backgroundPosition = `${(50 + ry * 1.4).toFixed(1)}% 0`
      }
      const sh = shadow.current
      if (sh) {
        const front = ((Math.round(pos) % N) + N) % N
        const b = Math.sin(T * 0.8 + front * 1.7) * still
        sh.style.opacity = (ent * (1 - 0.75 * turning) * (0.85 - b * 0.15)).toFixed(3)
        sh.style.transform = `scaleX(${(1 - b * 0.08).toFixed(3)})`
      }
      if (reduce || (k >= 1 && ent >= 1 && !still)) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const io = new IntersectionObserver(([en]) => {
      on = en.isIntersecting
      if (on && !raf) raf = requestAnimationFrame(frame)
      if (!on && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    })
    io.observe(st)
    // reduced motion: redraw once per change, no loop
    const kick = () => {
      if (on && !raf) raf = requestAnimationFrame(frame)
    }
    const ro = new ResizeObserver(kick)
    ro.observe(st)
    api.current = kick
    return () => {
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
    // keys are a fixed list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const api = useRef<() => void>(() => {})
  useEffect(() => api.current(), [index])

  return (
    <div ref={stage} className="qy-orbit">
      <span ref={shadow} className="qy-shadow" />
      {keys.map((k, n) => {
        const u = src(k)
        return (
          <div key={k} ref={(el) => void (items.current[n] = el)} className={'qy-o' + (MAN[k].w / MAN[k].h > 0.8 ? ' is-squat' : '')} onClick={() => onPick(n)}>
            <div className="qy-o-body">
              {Array.from({ length: LAYERS }, (_, l) => (
                <img key={l} className="qy-o-depth" src={u} alt="" decoding="async" style={{ transform: `translateZ(${-(l + 1) * 1.7}px)` }} />
              ))}
              <img className="qy-o-face" src={u} alt="" decoding="async" />
              <span className="qy-o-gloss" style={{ WebkitMaskImage: `url(${u})`, maskImage: `url(${u})` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
