import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BRANDS } from '../data/catalog'
import { Symbol } from '../components/Logo'
import { Arrow } from '../components/icons'
import { EASE } from '../lib/Reveal'
import { useStore } from '../state/store'
import './Footer.css'

/** Photography credits: free licences only (Pexels License / Unsplash License). */
const CREDITS = [
  ['Hero portrait', 'İlkin Efendiyev', 'Pexels'],
  ['Noor portrait', 'McFollis', 'Unsplash'],
  ['Bare-skin portrait', 'Andrea Piacquadio', 'Pexels'],
  ['Applying cream', 'Pırıl Şahin', 'Pexels'],
  ['Gel texture', 'Allec Gomes', 'Pexels'],
  ['Serum drop', 'Jill Burrow', 'Pexels'],
  ['Cream texture', 'Jocelyn Morales', 'Unsplash'],
  ['Sunscreen on skin', 'Anna Shvets', 'Pexels'],
]

/** 10 · Footer. */
export function Footer() {
  const { openConsult, setShop } = useStore()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'error' | 'done'>('idle')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setState(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'done' : 'error')
  }
  const shopStep = (step: 'cleanse' | 'treat' | 'hydrate' | 'protect') => (e: React.MouseEvent) => {
    e.preventDefault()
    setShop({ step, brand: 'all' })
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <footer className="ft" aria-labelledby="ft-title">
      <div className="wrap">
        <div className="ft-top">
          <div>
            <p className="mono ft-k">10 · Stay in order</p>
            <h2 id="ft-title" className="serif ft-title">
              New routines, refills and the odd note from Noor. <em>Twice a month.</em>
            </h2>
          </div>
          <form className="ft-form" onSubmit={submit} noValidate>
            <AnimatePresence mode="wait" initial={false}>
              {state === 'done' ? (
                <motion.p key="ok" className="ft-ok" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                  You're on the list. (Demo: nothing was sent or stored.)
                </motion.p>
              ) : (
                <motion.div key="form" exit={{ opacity: 0, y: -10 }}>
                  <label htmlFor="ft-email" className="sr-only">
                    Email address
                  </label>
                  <div className={'ft-field' + (state === 'error' ? ' is-error' : '')}>
                    <input
                      id="ft-email"
                      type="email"
                      autoComplete="email"
                      placeholder="Your email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (state === 'error') setState('idle')
                      }}
                      aria-invalid={state === 'error'}
                      aria-describedby="ft-email-note"
                    />
                    <button type="submit" aria-label="Subscribe">
                      <Arrow />
                    </button>
                  </div>
                  <p id="ft-email-note" className="ft-note" role={state === 'error' ? 'alert' : undefined}>
                    {state === 'error' ? 'That email looks incomplete. Check it and try again.' : 'Demo form. Nothing is sent anywhere.'}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>

        <div className="ft-cols">
          <nav aria-label="Shop">
            <p className="mono">Shop</p>
            <a href="#shop" onClick={shopStep('cleanse')}>Cleanse</a>
            <a href="#shop" onClick={shopStep('treat')}>Treat</a>
            <a href="#shop" onClick={shopStep('hydrate')}>Hydrate</a>
            <a href="#shop" onClick={shopStep('protect')}>Protect</a>
          </nav>
          <nav aria-label="Routines">
            <p className="mono">Routines</p>
            <button onClick={() => openConsult()}>Find your routine</button>
            <a href="#routine">Morning and night</a>
            <a href="#refills">Routine box &amp; refills</a>
            <a href="#order">Why order matters</a>
          </nav>
          <nav aria-label="Brands">
            <p className="mono">Brands</p>
            {BRANDS.map((b) => (
              <a key={b.id} href={b.site} target="_blank" rel="noreferrer">
                {b.name} ↗
              </a>
            ))}
          </nav>
          <div>
            <p className="mono">About</p>
            <a href="#about">From the counter</a>
            <details className="ft-credits">
              <summary>Photo credits</summary>
              <ul>
                {CREDITS.map(([what, who, where]) => (
                  <li key={what}>
                    {what}: {who}, {where}
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>

        <motion.div
          className="ft-mark"
          aria-hidden
          initial={{ y: '30%', opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.2, ease: EASE }}
        >
          <Symbol size={180} />
          <span className="serif">Skinorder</span>
        </motion.div>

        <div className="ft-fine">
          <p>
            Skinorder is a concept store made for a design portfolio. Nothing here is for sale. Product names, packaging and prices belong to their brands
            and were checked on the brands' official US sites on 15 December 2026. Noor Haddad and all reviews are fictional.
          </p>
          <p className="mono">© 2026 Skinorder concept</p>
        </div>
      </div>
    </footer>
  )
}
