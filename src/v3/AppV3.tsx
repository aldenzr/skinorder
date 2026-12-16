import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { StoreProvider } from '../state/store'
import { CartDrawer } from '../components/CartDrawer'
import { Consult } from '../components/Consult'
import { Box } from '../sections/Box'
import { Header3 } from './Header3'
import { Hero3 } from './Hero3'
import { HeroCard } from './HeroCard'
import { Intro } from './Intro'
import { INTRO } from './introState'

// the earlier orbit hero stays reachable at ?orbit
const ORBIT = typeof location !== 'undefined' && new URLSearchParams(location.search).has('orbit')
import { Footer3, Order, Reviews3, Shelf3 } from './Sections3'
import { Quality } from './Quality'
import { OurPromise } from './Promise'
import { BrandRows, YourRoutine } from './Brief3'
import './v3.css'
import './sections3.css'
import './overlays3.css'
import './promise.css'
import './brief3.css'
import './quality.css'
import './order.css'

/** Skinorder homepage, "Clear" direction (after Overlay's design language). */
export default function AppV3() {
  useEffect(() => {
    document.documentElement.classList.add('v3')
  }, [])
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header3 />
        <main id="main">
          {ORBIT ? <Hero3 /> : <HeroCard />}
          <YourRoutine />
          <Quality />
          <Order />
          <Shelf3>
            <BrandRows />
          </Shelf3>
          <OurPromise />
          <Box n="" />
          <Reviews3 />
        </main>
        <Footer3 />
        {INTRO && !ORBIT && <Intro />}
        <CartDrawer />
        <Consult />
      </StoreProvider>
    </MotionConfig>
  )
}
