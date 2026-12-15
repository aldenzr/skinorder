import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'

// "Clear" (v3) is the default. Earlier directions stay reachable for comparison: ?v2 (Daylight), ?legacy (first build).
// Each app is loaded on its own so their stylesheets never mix.
const q = new URLSearchParams(location.search)
const App = lazy(() => (q.has('legacy') ? import('./App') : q.has('v2') ? import('./v2/AppV2') : import('./v3/AppV3')))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </StrictMode>,
)
