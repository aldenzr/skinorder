import { useSyncExternalStore } from 'react'

/**
 * Opening sequence state, decided once before React's first render so the hero never flashes.
 * Plays once per visit (sessionStorage), never with reduced motion, and only where WebGL2 exists.
 * ?intro forces it (for review), ?nointro turns it off.
 */
const KEY = 'skinorder.intro.v1'

function decide(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const q = new URLSearchParams(location.search)
    if (q.has('nointro') || q.has('orbit')) return false
    if (location.hash && location.hash !== '#top') return false // deep links go straight to their section
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    if (!q.has('intro') && sessionStorage.getItem(KEY)) return false
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    sessionStorage.setItem(KEY, '1')
    return true
  } catch {
    return false
  }
}

export const INTRO = decide()
if (INTRO) document.documentElement.classList.add('intro-on')
else if (typeof document !== 'undefined') document.documentElement.classList.remove('intro-pre')

let playing = INTRO
const subs = new Set<() => void>()

/** Hands the page back: the hero's own entrance runs, the page scrolls again. */
export function endIntro() {
  if (!playing) return
  playing = false
  const h = document.documentElement
  h.classList.add('intro-out')
  h.classList.remove('intro-on', 'intro-land', 'intro-set', 'intro-pre')
  h.style.removeProperty('--io-land')
  window.setTimeout(() => h.classList.remove('intro-out'), 1600)
  subs.forEach((f) => f())
}

export function useIntroPlaying() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => playing,
    () => false,
  )
}
