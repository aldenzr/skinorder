import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { StoreProvider } from '../state/store'
import { useOffscreenPause } from '../lib/useOffscreenPause'
import { useSmoothScroll } from '../lib/smoothScroll'
import { CartDrawer } from '../components/CartDrawer'
import { Consult } from '../components/Consult'
import { Header3 } from './Header3'
import { Hero3 } from './Hero3'
import { HeroCard } from './HeroCard'
import { Intro } from './Intro' // the opening sequence

// the earlier orbit hero stays reachable at ?orbit
const ORBIT = typeof location !== 'undefined' && new URLSearchParams(location.search).has('orbit')
import { ReviewsStrip } from './ReviewsStrip'
import { Footer3 } from './Footer3'
import { Shelf3 } from './Shop3'
import { HowItWorks } from './HowItWorks'
import { Editorial } from './Editorial'
import { OurPromise } from './Promise'
// YourRoutine (./Brief3) is kept in the code but no longer shown; Layers replaces it as Section 02.
import { Layers } from './Layers'
import './v3.css'
import './sections3.css'
import './overlays3.css'
import './promise.css'
import './brief3.css'
import './editorial.css'
import './order.css'
import './hiw.css'
// the design system goes last: tokens and one rule per role, over every section sheet
import './system.css'
import './motion.css'
import './mobile.css'
// Skin Consult result: after the system sheet so its one button system applies there too
import './result3.css'
// Skin Consult questions: the same language as the result screen
import './consult3.css'
// square corners everywhere: last, over every section's own radius
import './square.css'

/** Skinorder homepage, "Clear" direction (after Overlay's design language). */
export default function AppV3() {
  useEffect(() => {
    document.documentElement.classList.add('v3')
  }, [])
  useOffscreenPause()
  useSmoothScroll()
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header3 />
        <main id="main">
          {ORBIT ? <Hero3 /> : <HeroCard />}
          <Shelf3 />
          <Layers />
          <Editorial />
          <HowItWorks />
          <OurPromise />
          <ReviewsStrip />
        </main>
        <Footer3 />
        <Intro />
        <CartDrawer />
        <Consult />
      </StoreProvider>
    </MotionConfig>
  )
}
