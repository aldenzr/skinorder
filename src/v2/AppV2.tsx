import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { StoreProvider } from '../state/store'
import { CartDrawer } from '../components/CartDrawer'
import { Consult } from '../components/Consult'
import { Box } from '../sections/Box'
import { Header2 } from './Header2'
import { Hero } from './Hero'
import { Statement } from './Statement'
import { Day } from './Day'
import { Shelf } from './Shelf'
import { Footer2 } from './Footer2'
import './v2.css'
import './sections.css'
import './overlays.css'

/** Skinorder homepage, "Daylight" direction (in review). */
export default function AppV2() {
  useEffect(() => {
    document.documentElement.classList.add('v2')
  }, [])
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header2 />
        <main id="main">
          <Hero />
          <Statement />
          <Day />
          <Shelf />
          <Box n="Nº 05" />
        </main>
        <Footer2 />
        <CartDrawer />
        <Consult />
      </StoreProvider>
    </MotionConfig>
  )
}
