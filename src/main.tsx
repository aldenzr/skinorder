import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'

// "Clear" (v3) is the default. Earlier directions stay reachable for comparison: ?v2 (Daylight), ?legacy (first build).
// Each app is loaded on its own so their stylesheets never mix.
const q = new URLSearchParams(location.search)
const load = () => (q.has('legacy') ? import('./App') : q.has('v2') ? import('./v2/AppV2') : import('./v3/AppV3'))
// a release can retire the file a cached page asks for: fetch the page fresh once (see index.html), then give up quietly
const RECOVER = 'skinorder.recover'
const App = lazy(() =>
  load().then(
    (m) => {
      try {
        sessionStorage.removeItem(RECOVER)
      } catch {
        /* storage off */
      }
      return m
    },
    (err) => {
      let tried = false
      try {
        tried = sessionStorage.getItem(RECOVER) === '1'
        sessionStorage.setItem(RECOVER, '1')
      } catch {
        /* storage off */
      }
      if (!tried) location.reload()
      document.documentElement.classList.remove('intro-pre', 'intro-on')
      throw err
    },
  ),
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </StrictMode>,
)
