import { useEffect } from 'react'
import Lenis from 'lenis'

/* Smooth page scrolling (Lenis). The page still scrolls natively underneath, so every scroll-linked animation,
   sticky section and the browser's own behaviour (find, keyboard, scrollbar, back/forward) work as before.
   - Wheel and trackpad: each notch sets a target and the page eases towards it, a little under 1:1, so a fast
     flick reads as one calm glide instead of a series of jumps. No extra momentum is added.
   - Touch: left native. Phones already glide with the finger; taking that over makes them feel laggy.
   - Overlays (consult, bag, menu, quick view): their own scrolling stays native, and the page holds still
     behind them while they lock it.
   - Same-page links (#section) and goTo() glide on one eased curve and keep the header offset.
   - Reduced motion: not started at all. */

export const SCROLL = {
  /** how far the page eases towards the wheel's target each frame (60 fps): lower is softer, never sluggish */
  lerp: 0.085,
  /** page distance per pixel of wheel input */
  wheel: 0.85,
  /** links and goTo: seconds for the glide, and its curve (a gentle ease-out) */
  jump: 1.4,
  jumpEase: (t: number) => 1 - Math.pow(1 - t, 4),
}

let lenis: Lenis | null = null

/** scroll the page to an element (or the top) on the shared curve; plain smooth scroll if Lenis isn't running */
export function glideTo(el: Element | null, top = false) {
  if (lenis) return void lenis.scrollTo(top ? 0 : (el as HTMLElement), { duration: SCROLL.jump, easing: SCROLL.jumpEase })
  if (top) window.scrollTo({ top: 0, behavior: 'smooth' })
  else el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const locked = () => document.body.style.overflow === 'hidden'

export function useSmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const l = new Lenis({
      autoRaf: true,
      lerp: SCROLL.lerp,
      wheelMultiplier: SCROLL.wheel,
      smoothWheel: true,
      syncTouch: false,
      // inside an open overlay, scrolling is the overlay's own
      prevent: (n) => n.getAttribute?.('aria-modal') === 'true',
      // a row that already took the gesture (the Shop and routine rows' sideways wheel) keeps it
      virtualScroll: (d) => !d.event.defaultPrevented,
    })
    lenis = l

    // the page holds still while an overlay locks it, and picks up where it is once released
    const sync = () => (locked() ? l.stop() : l.start())
    sync()
    const mo = new MutationObserver(sync)
    mo.observe(document.body, { attributes: true, attributeFilter: ['style'] })

    // same-page links glide (after any overlay lets go, e.g. the menu sheet), and the address still updates
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null
      // the skip link stays native: it moves keyboard focus, instantly
      if (!a || a.classList.contains('skip')) return
      const hash = a.getAttribute('href')!
      const top = hash === '#' || hash === '#top'
      const el = top ? null : document.getElementById(decodeURIComponent(hash.slice(1)))
      if (!top && !el) return
      e.preventDefault()
      let tries = 0
      const run = () => {
        if (locked() && tries++ < 40) return void window.setTimeout(run, 60)
        glideTo(el, top)
        if (location.hash !== hash) history.pushState(null, '', hash)
      }
      run()
    }
    document.addEventListener('click', click)

    return () => {
      document.removeEventListener('click', click)
      mo.disconnect()
      l.destroy()
      lenis = null
    }
  }, [])
}
