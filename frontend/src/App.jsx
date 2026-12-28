import { useSyncExternalStore } from 'react'
import ComingSoonPage from './pages/ComingSoonPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ResultsPage from './pages/ResultsPage.jsx'
import RubricsPage from './pages/RubricsPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import UploadsPage from './pages/UploadsPage.jsx'

function subscribe(onChange) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)

  switch (hash) {
    case '#signup':
      return <SignupPage />
    case '#rubrics':
      return <RubricsPage />
    case '#uploads':
      return <UploadsPage />
    case '#results':
      return <ResultsPage />
    case '#evaluation':
      return <ComingSoonPage active={hash} />
    default:
      return <LoginPage />
  }
}

export default App
