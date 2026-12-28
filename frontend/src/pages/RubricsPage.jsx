import { useEffect, useState } from 'react'
import { api } from '../api.js'
import AppLayout from '../components/layout/AppLayout.jsx'
import './RubricsPage.css'

// Sample rubric from the design, shown until the user saves their own.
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

function toRows(criteria) {
  return criteria.map((row, index) => ({
    ...row,
    id: index + 1,
    score: String(row.score),
  }))
}

function RubricsPage() {
  // null until the rubric has loaded, so a failed load can't be saved over.
  const [saved, setSaved] = useState(null)
  const [rows, setRows] = useState([])
  const [editing, setEditing] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    api('/rubric')
      .then(({ criteria }) => {
        const loaded = criteria.length > 0 ? toRows(criteria) : sampleRubric
        setSaved(loaded)
        setRows(loaded)
      })
      .catch((error) => setMessage(error.message))
  }, [])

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

  function deleteCriterion(id) {
    setRows((current) => current.filter((row) => row.id !== id))
  }

  function handleCancel() {
    setRows(saved)
    setEditing(false)
    setMessage('')
  }

  async function handleSave(event) {
    event.preventDefault()
    setMessage('')
    setSending(true)
    try {
      const { criteria } = await api('/rubric', { criteria: rows })
      setSaved(toRows(criteria))
      setRows(toRows(criteria))
      setEditing(false)
      setMessage('Rubric saved.')
    } catch (error) {
      setMessage(error.message)
    }
    setSending(false)
  }

  if (!saved) {
    return (
      <AppLayout active="#rubrics">
        <section className="rubric-card">
          <h1>Rubrics Editor</h1>
          <p role="status">{message || 'Loading…'}</p>
        </section>
      </AppLayout>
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
                readOnly: !editing || sending,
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
                    maxLength={100}
                    aria-label={`Criterion ${index + 1}`}
                    value={row.criterion}
                    autoFocus={row.criterion === ''}
                  />
                  <input
                    {...fieldProps}
                    className="rubric-description"
                    name="description"
                    maxLength={500}
                    aria-label={`Description ${index + 1}`}
                    value={row.description}
                  />
                  <input
                    {...fieldProps}
                    className="rubric-score"
                    type="number"
                    min="0"
                    max="1000"
                    name="score"
                    aria-label={`Score ${index + 1}`}
                    value={row.score}
                  />
                  {editing && rows.length > 1 && (
                    <button
                      type="button"
                      className="delete-button"
                      disabled={sending}
                      aria-label={`Delete criterion ${index + 1}`}
                      title="Delete"
                      onClick={() => deleteCriterion(row.id)}
                    >
                      ✕
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
          <p className="rubric-total">Total : {total} pts</p>
          <div className="rubric-tools">
            <button
              type="button"
              className="rubric-add"
              disabled={sending}
              onClick={addCriterion}
            >
              + Add Criterion
            </button>
            <button
              type="button"
              className="rubric-edit"
              disabled={sending}
              aria-pressed={editing}
              onClick={startEditing}
            >
              Edit
            </button>
          </div>
        </section>
        <div className="rubric-actions">
          <p role="status">{message}</p>
          <button
            type="button"
            className="rubric-cancel"
            disabled={sending}
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button type="submit" className="rubric-save" disabled={sending}>
            Save
          </button>
        </div>
      </form>
    </AppLayout>
  )
}

export default RubricsPage
