import { useEffect } from 'react'

/** Marks every top-level page section `is-off` while it is out of view, so the CSS
 *  can pause its looping animations. Offscreen loops still cost style work on every
 *  frame; paused, they resume from the same point when the section comes back. */
export function useOffscreenPause(selector = 'main > *, footer.of') {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(selector))
    if (!els.length || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle('is-off', !e.isIntersecting)
      },
      // loops sit inside their sections: they are running before they can be seen
      { rootMargin: '0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      els.forEach((el) => el.classList.remove('is-off'))
    }
  }, [selector])
}
