import manifest from '../data/images.json'

/* ── flyToBag: the product arcs from where you tapped into the Bag ─────────
   Called by the store whenever something is added. The cutout pops up at the
   last tap, then travels on a curve to the Bag in the header (x and y eased
   differently, which bends the path), shrinking as it goes. The Bag gives a
   small catch when it lands. Web Animations only, nothing stays in the DOM.
   Skipped with reduced motion, or when there is no v3 Bag on the page. */

type Entry = { w: number; h: number; widths: number[] }
const MAN = manifest as Record<string, Entry>
const src = (k: string) => {
  const e = MAN[k]
  if (!e) return ''
  const w = e.widths.find((x) => x >= 200) ?? e.widths[e.widths.length - 1]
  return `${import.meta.env.BASE_URL}img/${k}-${w}.webp`
}

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
let last = { x: 0, y: 0, t: 0 }
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => (last = { x: e.clientX, y: e.clientY, t: performance.now() }), { capture: true, passive: true })
}

export function flyToBag(keys: string[]) {
  if (typeof window === 'undefined' || !keys.length) return 0
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0
  const bag = document.querySelector<HTMLElement>('.o-bag')
  if (!bag) return 0
  const b = bag.getBoundingClientRect()
  if (!b.width) return 0
  // start at the tap, or the focused control for keyboard users
  let sx = last.x
  let sy = last.y
  if (performance.now() - last.t > 1500) {
    const f = document.activeElement?.getBoundingClientRect()
    sx = f && f.width ? f.left + f.width / 2 : innerWidth / 2
    sy = f && f.width ? f.top + f.height / 2 : innerHeight / 2
  }
  const ex = b.left + b.width - 14
  const ey = b.top + b.height / 2
  const list = keys.slice(0, 4)
  const DUR = 900
  const GAP = 90
  list.forEach((k, i) => {
    const u = src(k)
    if (!u) return
    const ox = document.createElement('div')
    const oy = document.createElement('div')
    const img = document.createElement('img')
    img.src = u
    img.alt = ''
    ox.className = 'fly-x'
    oy.className = 'fly-y'
    img.className = 'fly-img'
    oy.appendChild(img)
    ox.appendChild(oy)
    document.body.appendChild(ox)
    // a little fan when several go at once
    const spread = (i - (list.length - 1) / 2) * 34
    ox.style.left = sx + 'px'
    oy.style.top = sy + 'px'
    const o = { duration: DUR, delay: i * GAP, fill: 'both' as const }
    const ax = ox.animate([{ transform: `translateX(${spread}px)` }, { transform: `translateX(${ex - sx}px)` }], { ...o, easing: 'cubic-bezier(0.3, 0, 0.6, 1)' })
    oy.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${ey - sy}px)` }], { ...o, easing: 'cubic-bezier(0.55, 0, 0.8, 0.55)' })
    img.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4) rotate(0deg)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1) rotate(-4deg)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%, -50%) scale(0.18) rotate(-16deg)', opacity: 0.85 },
      ],
      { ...o, easing: 'ease-in-out' },
    )
    ax.onfinish = () => {
      ox.remove()
      if (i === list.length - 1) {
        bag.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 480, easing: EASE })
      }
    }
  })
  return DUR + (list.length - 1) * GAP // ms until the last one lands
}
