import AppLayout from '../components/layout/AppLayout.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import './ResultsPage.css'

// TODO: list the student's released results once the backend has them.
function StudentResultsPage() {
  return (
    <AppLayout active="#results">
      <div className="results">
        <PageHeader
          eyebrow="STUDENT WORKSPACE"
          title="My results"
          subtitle="Scores and feedback released by your instructor."
        />
        <p className="card results-empty">
          No results yet. Your scores and feedback will appear here after your
          instructor releases them.
        </p>
      </div>
    </AppLayout>
  )
}

export default StudentResultsPage
