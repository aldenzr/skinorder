import { useEffect, useRef } from 'react'

/* One product turning in the card: a Blender turntable of the real packaging, 33 frames from -40° to +40°
   (lights fixed, so the highlights roll over the bottle). It sways on its own on a slow cosine; a drag turns it
   by hand and it carries on from there. Reduced motion: it rests facing front and only turns when dragged. */
export const SPIN_FRAMES = 33
// products with turntable frames in public/img/spin/<id>/; the rest show their still photo for now
export const SPUN = new Set(['so-exfoliant'])
const PERIOD = 8000
const DRAG_PX = 120 // pixels of drag for the full sway

const src = (id: string, k: number) => `${import.meta.env.BASE_URL}img/spin/${id}/${String(k).padStart(2, '0')}.webp`

export function HeroSpin({ id, alt, reduce }: { id: string; alt: string; reduce: boolean | null }) {
  const img = useRef<HTMLImageElement>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = img.current
    const area = box.current
    if (!el || !area) return
    // fetch the whole turn up front (about 180 KB), so the first sway never waits on a frame
    for (let k = 0; k < SPIN_FRAMES; k++) new Image().src = src(id, k)
    let ph = Math.PI / 2 // facing front
    let cur = -1
    let last = performance.now()
    let raf = 0
    let drag: { x: number; u: number; dir: number } | null = null
    let seen = true
    const u = () => (1 - Math.cos(ph)) / 2
    const show = () => {
      const k = Math.round(u() * (SPIN_FRAMES - 1))
      if (k !== cur) {
        cur = k
        el.src = src(id, k)
      }
    }
    const tick = (t: number) => {
      const dt = Math.min(64, t - last)
      last = t
      if (!drag && !reduce && seen) ph += (dt / PERIOD) * 2 * Math.PI
      show()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // no work while the hero is scrolled away
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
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
      cancelAnimationFrame(raf)
      io.disconnect()
      area.removeEventListener('pointerdown', down)
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerup', up)
      area.removeEventListener('pointercancel', up)
    }
  }, [id, reduce])

  return (
    <div className="hz-spin" ref={box}>
      <img ref={img} src={src(id, (SPIN_FRAMES - 1) / 2)} alt={alt} draggable={false} decoding="async" />
    </div>
  )
}
