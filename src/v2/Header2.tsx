import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lockup } from '../components/Logo'
import { Arrow, Close } from '../components/icons'
import { useStore } from '../state/store'
import { EASE } from '../lib/Reveal'

const NAV = [
  { href: '#order', label: 'The order' },
  { href: '#shelf', label: 'The shelf' },
  { href: '#refills', label: 'Refills' },
  { href: '#about', label: 'About' },
]

/** Text-only navigation: no pill container, no icon buttons. The bag is a word and a count. */
export function Header2() {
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

  return (
    <>
      <header className={'dn' + (scrolled ? ' is-scrolled' : '')}>
        <a href="#top" className="dn-logo" aria-label="Skinorder home">
          <Lockup size={28} />
        </a>
        <nav aria-label="Main" className="dn-links">
          {NAV.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="dn-act">
          <button className="dn-consult" onClick={() => openConsult()}>
            Skin Consult
          </button>
          <button className="dn-bag" onClick={() => setCartOpen(true)} aria-label={`Open bag, ${count} items`}>
            Bag
            <motion.span key={pulse} className="mono" initial={pulse ? { y: -6, opacity: 0 } : false} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, ease: EASE }}>
              ({count})
            </motion.span>
          </button>
          <button className="dn-burger" onClick={() => setOpen(true)} aria-expanded={open}>
            Menu
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="dn-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div className="dn-sheet-top">
              <Lockup size={28} />
              <button onClick={() => setOpen(false)} aria-label="Close menu">
                <Close />
              </button>
            </div>
            <nav aria-label="Mobile">
              {NAV.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05, duration: 0.5, ease: EASE }}
                >
                  <span className="mono">0{i + 1}</span>
                  {l.label}
                </motion.a>
              ))}
            </nav>
            <button
              className="btn"
              onClick={() => {
                setOpen(false)
                openConsult()
              }}
            >
              Start the Skin Consult
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
