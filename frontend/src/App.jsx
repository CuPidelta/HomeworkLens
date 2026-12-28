import { useEffect, useState, useSyncExternalStore } from 'react'
import { api } from './api.js'
import { AuthContext } from './AuthContext.js'
import ClassesPage from './pages/ClassesPage.jsx'
import EvaluationPage from './pages/EvaluationPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ResultsPage from './pages/ResultsPage.jsx'
import RubricsPage from './pages/RubricsPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import StudentClassesPage from './pages/StudentClassesPage.jsx'
import StudentResultsPage from './pages/StudentResultsPage.jsx'
import UploadsPage from './pages/UploadsPage.jsx'

function subscribe(onChange) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function choosePage(user, hash) {
  if (!user) {
    return hash === '#signup' ? <SignupPage /> : <LoginPage />
  }

  if (user.role === 'student') {
    return hash === '#results' ? <StudentResultsPage /> : <StudentClassesPage />
  }

  switch (hash) {
    case '#classes':
      return <ClassesPage />
    case '#uploads':
      return <UploadsPage />
    case '#results':
      return <ResultsPage />
    case '#evaluation':
      return <EvaluationPage />
    default:
      return <RubricsPage />
  }
}

function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  // undefined until the server has said whether someone is logged in.
  const [user, setUser] = useState()
  const [newEmail, setNewEmail] = useState('')

  useEffect(() => {
    api('/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
  }, [])

  if (user === undefined) {
    return null
  }

  return (
    <AuthContext value={{ user, setUser, newEmail, setNewEmail }}>
      {choosePage(user, hash)}
    </AuthContext>
  )
}

export default App
