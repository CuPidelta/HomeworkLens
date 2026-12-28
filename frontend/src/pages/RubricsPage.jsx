import { useEffect, useState } from 'react'
import { api } from '../api.js'
import AppLayout from '../components/layout/AppLayout.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import './RubricsPage.css'

const minCriteria = 5

const header = (
  <PageHeader
    title="Rubric editor"
    subtitle="Set the criteria and point values used to score written assignments."
  />
)

// Sample rubric from the design, shown until the user saves their own.
const sampleTitle = 'Essay rubric (sample)'
const sampleRows = [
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

const blankRow = { criterion: '', description: '', score: '' }

function toRows(criteria) {
  return criteria.map((row, index) => ({
    ...row,
    id: index + 1,
    score: String(row.score),
  }))
}

function RubricsPage() {
  // null until the rubrics have loaded, so a failed load can't be saved over.
  const [rubrics, setRubrics] = useState(null)
  // null while the rubric on screen has not been saved yet.
  const [selectedId, setSelectedId] = useState(null)
  const [title, setTitle] = useState(sampleTitle)
  const [rows, setRows] = useState(sampleRows)
  const [editing, setEditing] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  function showRubric(rubric) {
    setSelectedId(rubric?.id ?? null)
    setTitle(rubric?.title ?? sampleTitle)
    setRows(rubric ? toRows(rubric.criteria) : sampleRows)
  }

  useEffect(() => {
    api('/rubrics')
      .then((data) => {
        setRubrics(data.rubrics)
        showRubric(data.rubrics[0])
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

  function startNewRubric() {
    startEditing()
    setSelectedId(null)
    setTitle('')
    setRows(
      Array.from({ length: minCriteria }, (_, index) => ({
        ...blankRow,
        id: index + 1,
      })),
    )
  }

  function chooseRubric(event) {
    const id = Number(event.target.value)
    showRubric(rubrics.find((rubric) => rubric.id === id))
    setMessage('')
  }

  function addCriterion() {
    startEditing()
    setRows((current) => [
      ...current,
      {
        ...blankRow,
        id: Math.max(0, ...current.map((row) => row.id)) + 1,
        added: true,
      },
    ])
  }

  function deleteCriterion(id) {
    setRows((current) => current.filter((row) => row.id !== id))
  }

  function handleCancel() {
    // A new rubric has no saved copy, so go back to the first one.
    showRubric(rubrics.find((rubric) => rubric.id === selectedId) ?? rubrics[0])
    setEditing(false)
    setMessage('')
  }

  async function handleSave(event) {
    event.preventDefault()
    setMessage('')
    setSending(true)
    try {
      const body = { title, criteria: rows }
      const { rubric } = selectedId
        ? await api(`/rubrics/${selectedId}`, body, 'PUT')
        : await api('/rubrics', body)
      setRubrics((current) =>
        selectedId
          ? current.map((old) => (old.id === rubric.id ? rubric : old))
          : [...current, rubric],
      )
      showRubric(rubric)
      setEditing(false)
      setMessage('Rubric saved.')
    } catch (error) {
      setMessage(error.message)
    }
    setSending(false)
  }

  if (!rubrics) {
    return (
      <AppLayout active="#rubrics">
        {header}
        <p className="card rubric-loading" role="status">
          {message || 'Loading…'}
        </p>
      </AppLayout>
    )
  }

  return (
    <AppLayout active="#rubrics">
      {header}
      <form onSubmit={handleSave}>
        <section className="card rubric-card">
          <div className="rubric-title">
            {editing ? (
              <label>
                Title
                <input
                  name="title"
                  required
                  maxLength={100}
                  readOnly={sending}
                  value={title}
                  autoFocus={title === ''}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
            ) : (
              <label>
                Rubric
                <select
                  value={selectedId ?? ''}
                  disabled={sending}
                  onChange={chooseRubric}
                >
                  {selectedId === null && <option value="">{title}</option>}
                  {rubrics.map((rubric) => (
                    <option key={rubric.id} value={rubric.id}>
                      {rubric.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!editing && (
              <button
                type="button"
                className="button"
                disabled={sending}
                onClick={startNewRubric}
              >
                + New rubric
              </button>
            )}
          </div>
          <div className="rubric-row rubric-head" aria-hidden="true">
            <span>No.</span>
            <span>Criterion</span>
            <span>Description</span>
            <span className="rubric-score">Points</span>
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
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <input
                    {...fieldProps}
                    className="rubric-criterion"
                    name="criterion"
                    maxLength={100}
                    aria-label={`Criterion ${index + 1}`}
                    value={row.criterion}
                    autoFocus={row.added}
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
                  {editing && rows.length > minCriteria && (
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
          <div className="rubric-tools">
            <button
              type="button"
              className="button rubric-add"
              disabled={sending}
              onClick={addCriterion}
            >
              + Add criterion
            </button>
            <button
              type="button"
              className="button rubric-edit"
              disabled={sending}
              aria-pressed={editing}
              onClick={startEditing}
            >
              Edit
            </button>
            {editing && rows.length <= minCriteria && (
              <p>A rubric needs at least {minCriteria} criteria.</p>
            )}
            <p className="rubric-total">Total: {total} points</p>
          </div>
        </section>
        <div className="rubric-actions">
          <p role="status">{message}</p>
          <button
            type="button"
            className="button rubric-cancel"
            disabled={sending}
            onClick={handleCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="button button--primary rubric-save"
            disabled={sending}
          >
            Save rubric
          </button>
        </div>
      </form>
    </AppLayout>
  )
}

export default RubricsPage
