import { MotionConfig } from 'motion/react'
import { StoreProvider } from './state/store'
import { Header } from './components/Header'
import { CartDrawer } from './components/CartDrawer'
import { Consult } from './components/Consult'
import { HeroA } from './sections/hero/HeroA'
import { RoutineDay } from './sections/RoutineDay'
import { Steps } from './sections/Steps'
import { Shop } from './sections/Shop'
import { Brands } from './sections/Brands'
import { Order } from './sections/Order'
import { Counter } from './sections/Counter'
import { Reviews } from './sections/Reviews'
import { Box } from './sections/Box'
import { Footer } from './sections/Footer'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main">
          <HeroA />
          <RoutineDay />
          <Steps />
          <Shop />
          <Brands />
          <Order />
          <Counter />
          <Reviews />
          <Box />
        </main>
        <Footer />
        <CartDrawer />
        <Consult />
      </StoreProvider>
    </MotionConfig>
  )
}
