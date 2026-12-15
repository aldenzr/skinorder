import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BRANDS } from '../data/catalog'
import { Symbol } from '../components/Logo'
import { Arrow } from '../components/icons'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'

/** Photography on this page: free licences only (Pexels License). */
const CREDITS = [
  ['Hero, light through blinds', 'Hannah Bickmore'],
  ['Skin close-up', 'nana'],
  ['Water on forearms', 'Victoria Rudik'],
  ['Portrait, cheekbone light', 'Polina Kovaleva'],
  ['Cheek and jaw', 'Valeria Boltneva'],
  ['Profile in low sun', 'Nikolina'],
  ['Wall with plant shadow', 'Hanna Pad'],
]

/** Sylvane's black footer and newsletter line, closed by Sincère's full-width wordmark. */
export function Footer2() {
  const { openConsult } = useStore()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'error' | 'done'>('idle')
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setState(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? 'done' : 'error')
  }

  return (
    <footer className="df" aria-labelledby="df-title">
      <div className="d-wrap">
        <div className="d-grid df-top">
          <p className="mono d-k df-k">
            <b>Nº 06</b> Letters
          </p>
          <h2 id="df-title" className="d-say df-title">
            New routines and refill notes, <em>twice a month.</em>
          </h2>
          <form className="df-form" onSubmit={submit} noValidate>
            <AnimatePresence mode="wait" initial={false}>
              {state === 'done' ? (
                <motion.p key="ok" className="df-ok" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                  You're on the list. Demo only: nothing was sent or stored.
                </motion.p>
              ) : (
                <motion.div key="form" exit={{ opacity: 0, y: -10 }}>
                  <label htmlFor="df-email" className="mono df-label">
                    Email address
                  </label>
                  <div className={'df-field' + (state === 'error' ? ' is-error' : '')}>
                    <input
                      id="df-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (state === 'error') setState('idle')
                      }}
                      aria-invalid={state === 'error'}
                      aria-describedby="df-note"
                    />
                    <button type="submit">
                      Subscribe <Arrow />
                    </button>
                  </div>
                  <p id="df-note" className="df-note" role={state === 'error' ? 'alert' : undefined}>
                    {state === 'error' ? 'That email looks incomplete. Check it and try again.' : 'Demo form. Nothing is sent anywhere.'}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>

        <div className="d-grid df-cols">
          <nav aria-label="Routines">
            <p className="mono">Routines</p>
            <button onClick={() => openConsult()}>Skin Consult</button>
            <a href="#order">The order</a>
            <a href="#refills">Box and refills</a>
          </nav>
          <nav aria-label="Brands">
            <p className="mono">Brands</p>
            {BRANDS.map((b) => (
              <a key={b.id} href={b.site} target="_blank" rel="noreferrer">
                {b.name} <span aria-hidden>↗</span>
              </a>
            ))}
          </nav>
          <div>
            <p className="mono">Photography</p>
            <ul className="df-credits">
              {CREDITS.map(([what, who]) => (
                <li key={what}>
                  {who} <span>· {what}</span>
                </li>
              ))}
              <li>
                Pexels License <span>· free to use</span>
              </li>
            </ul>
          </div>
          <p className="df-fine">
            Skinorder is a concept store made for a design portfolio. Nothing here is for sale. Product names, packaging and prices belong to their brands and
            were checked on the brands' official US sites on 15 December 2026.
          </p>
        </div>
      </div>

      <motion.div
        className="df-mark"
        aria-hidden
        initial={{ y: '24%', opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 1.4, ease: EASE }}
      >
        <Symbol size={200} />
        <span>Skinorder</span>
      </motion.div>
      <div className="d-wrap df-base mono">
        <span>© 2026 Skinorder · a concept</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  )
}
