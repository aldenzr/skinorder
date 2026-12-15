import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lockup } from './Logo'
import { Arrow, Bag, Close, Menu } from './icons'
import { useStore } from '../state/store'
import { FREE_SHIPPING } from '../data/catalog'
import './Header.css'

export const NAV = [
  { href: '#routine', label: 'Routines' },
  { href: '#shop', label: 'Shop by step' },
  { href: '#brands', label: 'Brands' },
  { href: '#refills', label: 'Refills' },
  { href: '#about', label: 'About' },
]

export function Header() {
  const { count, setCartOpen, pulse, openConsult } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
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
      <div className="promo">
        <p>
          Free shipping on routines over ${FREE_SHIPPING} <span className="promo-demo">(demo)</span>
        </p>
      </div>
      <header className={'nav' + (scrolled ? ' is-scrolled' : '')}>
        <div className="nav-in wrap">
          <a href="#top" className="nav-logo" aria-label="Skinorder home">
            <Lockup size={30} />
          </a>
          <nav aria-label="Main" className="nav-links">
            {NAV.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <button className="nav-cta" onClick={() => openConsult()}>
              Find your routine
            </button>
            <button className="nav-cart" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`}>
              <Bag />
              <motion.span
                key={pulse}
                className="nav-badge"
                data-empty={count === 0}
                initial={pulse ? { scale: 1.6 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              >
                {count}
              </motion.span>
            </button>
            <button className="nav-burger" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
              <Menu />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="sheet-top wrap">
              <Lockup size={30} />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="nav-cart">
                <Close />
              </button>
            </div>
            <nav className="sheet-links wrap" aria-label="Mobile">
              {NAV.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="serif"
                >
                  <span className="mono">0{i + 1}</span>
                  {l.label}
                </motion.a>
              ))}
            </nav>
            <div className="sheet-foot wrap">
              <p className="muted">Not sure which routine is yours? Four questions, one routine.</p>
              <button
                className="btn"
                onClick={() => {
                  setOpen(false)
                  openConsult()
                }}
              >
                Find your routine
                <span className="btn-dot">
                  <Arrow />
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
