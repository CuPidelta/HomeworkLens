import AppLayout from '../components/layout/AppLayout.jsx'
import './ResultsPage.css'

// TODO: list the student's released results once the backend has them.
function StudentResultsPage() {
  return (
    <AppLayout active="#results">
      <div className="results">
        <header className="results-header">
          <h1>My results</h1>
        </header>
        <p>
          No results yet. Your scores and feedback will appear here after your
          instructor releases them.
        </p>
      </div>
    </AppLayout>
  )
}

export default StudentResultsPage
