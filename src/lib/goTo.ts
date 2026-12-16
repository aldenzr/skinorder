/**
 * Scroll to a section once any overlay (consult, menu, cart) has let go of the page:
 * waits until the body scroll lock is released, then scrolls smoothly.
 */
export function goTo(id: string, wait = 120) {
  let tries = 0
  const run = () => {
    if (document.body.style.overflow === 'hidden' && tries++ < 40) return void window.setTimeout(run, 60)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  window.setTimeout(run, wait)
}
