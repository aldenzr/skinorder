import { useEffect, useRef } from 'react'

/* One product turning in the card: a Blender turntable of the real packaging, -40° to +40° (lights fixed, so the
   highlights roll over the bottle). It sways on its own on a slow cosine; a drag turns it by hand and it carries on
   from there. Reduced motion: it rests facing front and only turns when dragged.
   Smoothness: every frame is decoded before the turn starts, and it is drawn on a canvas that blends the two
   nearest frames, so the motion is continuous between the rendered angles and no frame is decoded mid-turn. */
// products with turntable frames in public/img/spin/<id>/ (and how many); the rest show their still photo for now
export const SPIN: Record<string, number> = { 'so-exfoliant': 65, 'so-brightening': 65 }
const PERIOD = 9000
const DRAG_PX = 120 // pixels of drag for the full sway

const src = (id: string, k: number) => `${import.meta.env.BASE_URL}img/spin/${id}/${String(k).padStart(2, '0')}.webp`

export function HeroSpin({ id, alt, reduce }: { id: string; alt: string; reduce: boolean | null }) {
  const n = SPIN[id]
  const poster = useRef<HTMLImageElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = cv.current
    const area = box.current
    const still = poster.current
    if (!canvas || !area || !still) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let alive = true
    let frames: HTMLImageElement[] | null = null
    let ph = Math.PI / 2 // facing front
    let drawn = -1
    let last = performance.now()
    let raf = 0
    let drag: { x: number; u: number; dir: number } | null = null
    let seen = true
    const u = () => (1 - Math.cos(ph)) / 2

    // the whole turn, decoded up front; until then the front frame stands in
    Promise.all(
      Array.from({ length: n }, (_, k) => {
        const im = new Image()
        im.src = src(id, k)
        return im.decode().then(() => im)
      }),
    )
      .then((all) => {
        if (!alive) return
        frames = all
        canvas.width = all[0].naturalWidth
        canvas.height = all[0].naturalHeight
        drawn = -1
        draw()
        canvas.style.visibility = 'visible'
        still.style.visibility = 'hidden'
      })
      .catch(() => {}) // a frame failed: the still front view stays

    const draw = () => {
      if (!frames) return
      const pos = u() * (n - 1)
      if (Math.abs(pos - drawn) < 0.01) return
      drawn = pos
      const i = Math.min(n - 2, Math.floor(pos))
      const f = pos - i
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = 1
      ctx.drawImage(frames[i], 0, 0)
      if (f > 0.02) {
        ctx.globalAlpha = f
        ctx.drawImage(frames[i + 1], 0, 0)
      }
    }
    const tick = (t: number) => {
      const dt = Math.min(64, t - last)
      last = t
      if (!drag && !reduce && seen) ph += (dt / PERIOD) * 2 * Math.PI
      draw()
      // the loop stops while the hero is scrolled away and nobody is dragging
      raf = seen || drag ? requestAnimationFrame(tick) : 0
    }
    raf = requestAnimationFrame(tick)
    // no work while the hero is scrolled away
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    })
    io.observe(area)

    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, u: u(), dir: Math.sin(ph) < 0 ? -1 : 1 }
      area.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const v = Math.min(1, Math.max(0, drag.u + (e.clientX - drag.x) / DRAG_PX))
      ph = Math.acos(1 - 2 * v) * drag.dir
    }
    const up = () => (drag = null)
    area.addEventListener('pointerdown', down)
    area.addEventListener('pointermove', move)
    area.addEventListener('pointerup', up)
    area.addEventListener('pointercancel', up)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      io.disconnect()
      area.removeEventListener('pointerdown', down)
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerup', up)
      area.removeEventListener('pointercancel', up)
    }
  }, [id, n, reduce])

  return (
    <div className="hz-spin" ref={box}>
      <img ref={poster} src={src(id, (n - 1) / 2)} alt={alt} draggable={false} decoding="async" />
      <canvas ref={cv} aria-hidden style={{ visibility: 'hidden' }} />
    </div>
  )
}
