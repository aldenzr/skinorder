import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lockup } from '../components/Logo'
import { useStore } from '../state/store'
import { FREE_SHIPPING } from '../data/catalog'
import { EASE } from '../lib/Reveal'

const NAV = [
  { href: '#order', label: 'How it works' },
  { href: '#shelf', label: 'Shop' },
  { href: '#refills', label: 'Routine box' },
]

/** Wordmark left; quiet text links and one black pill on the right. */
export function Header3() {
  const { count, setCartOpen, pulse, openConsult } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const bag = (
    <button className="o-bag" onClick={() => setCartOpen(true)} aria-label={`Bag, ${count} item${count === 1 ? '' : 's'}`}>
      Bag
      <motion.span key={pulse} className="o-bag-n" initial={pulse ? { scale: 1.5 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>
        {count}
      </motion.span>
    </button>
  )

  return (
    <>
      <p className={'o-promo' + (scrolled ? ' is-hidden' : '')}>
        Free shipping on routines over ${FREE_SHIPPING}
        <span>(demo)</span>
      </p>
      <header className={'o-nav' + (scrolled ? ' is-scrolled' : '')}>
        <a href="#top" className="o-logo" aria-label="Skinorder home">
          <Lockup size={26} />
        </a>
        <nav className="o-links" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
          {bag}
          <button className="o-pill o-pill-dark" onClick={() => openConsult()}>
            Skin Consult
          </button>
        </nav>
        <div className="o-nav-m">
          {bag}
          <button className="o-menu" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="o-sheet">
            Menu
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="o-sheet"
            className="o-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <div className="o-sheet-top">
              <Lockup size={26} />
              <button className="o-menu" onClick={() => setOpen(false)} autoFocus>
                Close
              </button>
            </div>
            <nav aria-label="Menu">
              <motion.button
                type="button"
                className="o-sheet-consult"
                onClick={() => {
                  setOpen(false)
                  openConsult()
                }}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                Skin Consult
              </motion.button>
              {NAV.map((n, i) => (
                <motion.a
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 * (i + 1), duration: 0.5, ease: EASE }}
                >
                  {n.label}
                </motion.a>
              ))}
            </nav>
            <button
              className="o-pill o-pill-dark o-pill-wide"
              onClick={() => {
                setOpen(false)
                openConsult()
              }}
            >
              Start the Skin Consult
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
