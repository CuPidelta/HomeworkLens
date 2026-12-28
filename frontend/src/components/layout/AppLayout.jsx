import './AppLayout.css'

const tabs = [
  { hash: '#rubrics', label: 'Rubrics' },
  { hash: '#uploads', label: 'Uploads' },
  { hash: '#results', label: 'Results' },
  { hash: '#evaluation', label: 'Evaluation' },
]

function AppLayout({ active, children }) {
  return (
    <div className="app">
      <header className="app-header">
        <p className="app-logo">HomeworkLens</p>
        <nav className="app-nav" aria-label="Main">
          {tabs.map((tab) => (
            <a
              key={tab.hash}
              href={tab.hash}
              aria-current={tab.hash === active ? 'page' : undefined}
            >
              {tab.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="app-main">{children}</main>
    </div>
  )
}

export default AppLayout
