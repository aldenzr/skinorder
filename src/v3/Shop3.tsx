import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { PRODUCTS, money, stepById, type Product } from '../data/catalog'
import { QuickView, type FlyFrom } from '../sections/Shop'
import { Img, isSquat } from '../lib/Img'
import { EASE } from '../lib/Reveal'
import { HEADING_IN } from '../lib/motion'
import { useStore } from '../state/store'
import './shop3.css'

/* ── Shop ───────────────────────────────────────────────────────────────────────
   The line, straight after the hero under a one-line title: eight tiles in a sliding row, four
   in view on desktop. It moves by touch swipe, trackpad (sideways), mouse drag and, from 801px
   up, one quiet arrow beside the title, settling on a card each time. Uses the existing catalogue, Bag (addProduct) and Quick view. */

/** Where the product sits inside a tile: the image's box, fitted to the cut-out's shape (for the Quick view flight). */
function imageBox(card: HTMLElement): FlyFrom | undefined {
  const im = card.querySelector('img')
  if (!im) return
  const r = im.getBoundingClientRect()
  const ar = (im.naturalWidth || im.width) / (im.naturalHeight || im.height) || 1
  const fw = r.width / r.height > ar ? r.height * ar : r.width
  const fh = r.width / r.height > ar ? r.height : r.width / ar
  // the tile's already-loaded image travels with the flight, so the bottle never blanks while the larger file loads
  return { left: r.left + (r.width - fw) / 2, top: r.top + (r.height - fh) / 2, width: fw, height: fh, src: im.currentSrc || im.src }
}

export function Shelf3() {
  const { addProduct } = useStore()
  const still = !!useReducedMotion()
  const [qv, setQv] = useState<{ p: Product; from?: FlyFrom } | null>(null)
  // the tile stays empty until the bottle has flown back into it, so it is never shown twice
  const [out, setOut] = useState<string | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const list = PRODUCTS

  const add = (p: Product) => {
    addProduct(p.id)
    setAdded(p.id)
    window.setTimeout(() => setAdded((x) => (x === p.id ? null : x)), 1600)
  }
  const open = (p: Product, el?: HTMLElement) => {
    setOut(p.id)
    setQv({ p, from: el && !still ? imageBox(el) : undefined })
  }

  /* mouse drag (touch and trackpads scroll the row natively). Snapping is off while the row
     follows the pointer; on release it glides to the nearest card, a fast flick carrying on
     to the next one, and a drag never counts as a click on the tile under the pointer */
  const track = useRef<HTMLUListElement>(null)
  const drag = useRef<{ x: number; left: number; t: number; v: number; moved: boolean } | null>(null)
  const swallowClick = useRef(false)

  /* the arrows: each click slides the row by one card, the cards gliding across (snapping is off
     during the glide, so it never jumps); clicks in quick succession add up. The left arrow is
     dimmed at the start, the right one at the end */
  const [ends, setEnds] = useState({ start: true, end: false })
  const measure = useCallback(() => {
    const el = track.current
    if (el) setEnds({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 })
  }, [])
  useEffect(() => {
    const el = track.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])
  const glide = useRef<{ raf: number; to: number } | null>(null)
  const slide = (dir: 1 | -1) => {
    const el = track.current
    if (!el) return
    const items = el.children
    const step = items.length > 1 ? (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft : el.clientWidth
    const max = el.scrollWidth - el.clientWidth
    const g = glide.current
    const base = g ? g.to : el.scrollLeft
    // the next card edge in that direction (at the end the last position is the row's own end)
    const to = Math.min(max, Math.max(0, (dir > 0 ? Math.floor(base / step + 0.01) + 1 : Math.ceil(base / step - 0.01) - 1) * step))
    if (Math.abs(to - base) < 1) return
    if (g) cancelAnimationFrame(g.raf)
    if (still) {
      glide.current = null
      el.scrollLeft = to
      return
    }
    const from = el.scrollLeft
    const dur = Math.min(900, 520 + Math.abs(to - from) * 0.12)
    const t0 = performance.now()
    el.classList.add('is-gliding')
    const ease = (x: number) => 1 - Math.pow(1 - x, 3)
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur)
      el.scrollLeft = from + (to - from) * ease(k)
      if (k < 1) glide.current = { raf: requestAnimationFrame(tick), to }
      else {
        glide.current = null
        el.classList.remove('is-gliding')
        measure()
      }
    }
    glide.current = { raf: requestAnimationFrame(tick), to }
  }
  const onPointerDown = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    if (glide.current) {
      cancelAnimationFrame(glide.current.raf)
      glide.current = null
      e.currentTarget.classList.remove('is-gliding')
    }
    drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, t: e.timeStamp, v: 0, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    const d = drag.current
    const el = e.currentTarget
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved) {
      if (Math.abs(dx) < 6) return
      d.moved = true
      el.setPointerCapture(e.pointerId)
      el.classList.add('is-dragging')
    }
    const next = d.left - dx
    const dt = Math.max(1, e.timeStamp - d.t)
    d.v = 0.8 * ((next - el.scrollLeft) / dt) + 0.2 * d.v
    d.t = e.timeStamp
    el.scrollLeft = next
  }
  const endDrag = (e: React.PointerEvent<HTMLUListElement>) => {
    const d = drag.current
    const el = e.currentTarget
    drag.current = null
    if (!d?.moved) return
    swallowClick.current = true
    window.setTimeout(() => (swallowClick.current = false), 0)
    const items = el.children
    const step = items.length > 1 ? (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft : el.clientWidth
    const max = el.scrollWidth - el.clientWidth
    // only a flick still moving at release carries on to the next card; a drag that came to rest lands where it is
    const v = e.timeStamp - d.t > 80 ? 0 : d.v
    const flick = Math.abs(v) > 0.5 ? Math.sign(v) * 0.5 : 0
    const left = Math.min(max, Math.max(0, Math.round(el.scrollLeft / step + flick) * step))
    const settle = () => el.classList.remove('is-dragging')
    if (still) {
      el.scrollLeft = left
      settle()
      return
    }
    el.scrollTo({ left, behavior: 'smooth' })
    // snapping comes back once the glide has landed
    let done = false
    const finish = () => {
      if (done) return
      done = true
      settle()
    }
    el.addEventListener('scrollend', finish, { once: true })
    window.setTimeout(finish, 700)
  }

  return (
    <section className="o-sec sp" id="shelf" aria-labelledby="sp-title">
      <div className="sp-in">
        <div className="sp-line">
          <div className="sp-head-row">
            <motion.h2 id="sp-title" className="o-h2 sp-h2 sp-title-one" {...HEADING_IN}>
              The essentials
            </motion.h2>
            <div className="sp-arrows">
              <button type="button" className="sp-arrow sp-prev" onClick={() => slide(-1)} disabled={ends.start} aria-controls="sp-row" aria-label="Previous product">
                <span aria-hidden>←</span>
              </button>
              <button type="button" className="sp-arrow sp-next" onClick={() => slide(1)} disabled={ends.end} aria-controls="sp-row" aria-label="Next product">
                <span aria-hidden>→</span>
              </button>
            </div>
          </div>
          <ul
            className="sp-grid"
            id="sp-row"
            ref={track}
            onScroll={measure}
            data-lenis-prevent-horizontal
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onClickCapture={(e) => {
              if (swallowClick.current) {
                e.preventDefault()
                e.stopPropagation()
              }
            }}
            onDragStart={(e) => e.preventDefault()}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((p) => (
                <motion.li key={p.id} layout={!still} className="sp-item" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                  <button
                    type="button"
                    className={'sp-tile' + (isSquat(p.img) ? ' is-squat' : '') + (qv?.p.id === p.id || out === p.id ? ' is-out' : '')}
                    onClick={(e) => open(p, e.currentTarget)}
                    aria-label={`${p.name}, ${money(p.price)}. Quick view`}
                  >
                    <span className="sp-tile-img">
                      <span className="sp-obj">
                        <Img k={p.img} sizes="(max-width: 800px) 60vw, 200px" alt="" />
                      </span>
                    </span>
                    <span className="sp-tile-view" aria-hidden>
                      Quick view
                    </span>
                  </button>
                  <div className="sp-meta">
                    <div>
                      <p className="sp-name">{p.name}</p>
                      <p className="sp-price">
                        {money(p.price)} <span>· {stepById(p.step).name}</span>
                      </p>
                    </div>
                    <button type="button" className={'o-mini sp-add' + (added === p.id ? ' is-added' : '')} onClick={() => add(p)} aria-label={`Add ${p.name} to bag`}>
                      {added === p.id ? 'Added' : 'Add'}
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>

      </div>

      {createPortal(<AnimatePresence onExitComplete={() => setOut(null)}>{qv && <QuickView key={qv.p.id} p={qv.p} from={qv.from} onClose={() => setQv(null)} />}</AnimatePresence>, document.body)}
    </section>
  )
}
