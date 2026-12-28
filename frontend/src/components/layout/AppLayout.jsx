import { useContext, useState } from 'react'
import { api } from '../../api.js'
import { AuthContext } from '../../AuthContext.js'
import './AppLayout.css'

const tabs = [
  { hash: '#rubrics', label: 'Rubrics' },
  { hash: '#uploads', label: 'Uploads' },
  { hash: '#results', label: 'Results' },
  { hash: '#evaluation', label: 'Evaluation' },
]

const studentTabs = tabs.filter((tab) => tab.hash === '#results')

function AppLayout({ active, children }) {
  const { user, setUser } = useContext(AuthContext)
  const [logoutFailed, setLogoutFailed] = useState(false)

  const visibleTabs = user.role === 'student' ? studentTabs : tabs

  async function handleLogout() {
    try {
      await api('/logout', {})
      window.location.hash = '#login'
      setUser(null)
    } catch {
      setLogoutFailed(true)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <p className="app-logo">HomeworkLens</p>
        <nav className="app-nav" aria-label="Main">
          {visibleTabs.map((tab) => (
            <a
              key={tab.hash}
              href={tab.hash}
              aria-current={tab.hash === active ? 'page' : undefined}
            >
              {tab.label}
            </a>
          ))}
        </nav>
        <button
          type="button"
          className="app-logout"
          title={`Logged in as ${user.username} (${user.role})`}
          onClick={handleLogout}
        >
          {logoutFailed ? 'Try again' : 'Log out'}
        </button>
      </header>
      <main className="app-main">{children}</main>
    </div>
  )
}

export default AppLayout
