import { useState } from 'react'
import AppLayout from '../components/layout/AppLayout.jsx'
import './RubricsPage.css'

// Sample rubric from the design, until the backend can provide one.
const sampleRubric = [
  {
    id: 1,
    criterion: 'Thesis and focus',
    description: 'Clear central claim that guides the paper',
    score: '20',
  },
  {
    id: 2,
    criterion: 'Organization',
    description: 'Logical order, paragraphs, transitions',
    score: '20',
  },
  {
    id: 3,
    criterion: 'Evidence and support',
    description: 'Relevant, specific support for claims',
    score: '20',
  },
  {
    id: 4,
    criterion: 'Grammar and mechanics',
    description: 'Spelling, punctuation, sentence control',
    score: '20',
  },
  {
    id: 5,
    criterion: 'Clarity of expression',
    description: 'Precise, readable language',
    score: '20',
  },
]

function RubricsPage() {
  const [saved, setSaved] = useState(sampleRubric)
  const [rows, setRows] = useState(sampleRubric)
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState('')

  const total = rows.reduce((sum, row) => sum + Number(row.score), 0)

  function updateRow(id, event) {
    const { name, value } = event.target
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [name]: value } : row)),
    )
  }

  function startEditing() {
    setEditing(true)
    setMessage('')
  }

  function addCriterion() {
    startEditing()
    setRows((current) => [
      ...current,
      {
        id: Math.max(0, ...current.map((row) => row.id)) + 1,
        criterion: '',
        description: '',
        score: '',
      },
    ])
  }

  function handleCancel() {
    setRows(saved)
    setEditing(false)
    setMessage('')
  }

  function handleSave(event) {
    event.preventDefault()
    // TODO: send the rubric to the backend once it has a rubrics route.
    setSaved(rows)
    setEditing(false)
    setMessage(
      'Kept until you leave this page. Saving to the server is not connected yet.',
    )
  }

  return (
    <AppLayout active="#rubrics">
      <form onSubmit={handleSave}>
        <section className="rubric-card">
          <h1>Rubrics Editor</h1>
          <div className="rubric-row rubric-head" aria-hidden="true">
            <span>No.</span>
            <span>Criterion</span>
            <span>Description</span>
            <span className="rubric-score">Score</span>
          </div>
          <ol className={editing ? 'rubric-list is-editing' : 'rubric-list'}>
            {rows.map((row, index) => {
              const fieldProps = {
                readOnly: !editing,
                required: true,
                onChange: (event) => updateRow(row.id, event),
              }

              return (
                <li key={row.id} className="rubric-row">
                  <span>{index + 1}.</span>
                  <input
                    {...fieldProps}
                    className="rubric-criterion"
                    name="criterion"
                    aria-label={`Criterion ${index + 1}`}
                    value={row.criterion}
                    autoFocus={row.criterion === ''}
                  />
                  <input
                    {...fieldProps}
                    className="rubric-description"
                    name="description"
                    aria-label={`Description ${index + 1}`}
                    value={row.description}
                  />
                  <input
                    {...fieldProps}
                    className="rubric-score"
                    type="number"
                    min="0"
                    name="score"
                    aria-label={`Score ${index + 1}`}
                    value={row.score}
                  />
                </li>
              )
            })}
          </ol>
          <p className="rubric-total">Total : {total} pts</p>
          <div className="rubric-tools">
            <button type="button" className="rubric-add" onClick={addCriterion}>
              + Add Criterion
            </button>
            <button
              type="button"
              className="rubric-edit"
              aria-pressed={editing}
              onClick={startEditing}
            >
              Edit
            </button>
          </div>
        </section>
        <div className="rubric-actions">
          <p role="status">{message}</p>
          <button type="button" className="rubric-cancel" onClick={handleCancel}>
            Cancel
          </button>
          <button type="submit" className="rubric-save">
            Save
          </button>
        </div>
      </form>
    </AppLayout>
  )
}

export default RubricsPage
