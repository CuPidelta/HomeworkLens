import { useEffect, useState } from 'react'
import { api, remove } from '../api.js'
import AppLayout from '../components/layout/AppLayout.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import './ClassesPage.css'

function ClassCard({ item, rubrics, onChange, onDelete, onMessage }) {
  const [sending, setSending] = useState(false)

  async function handleAdd(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { title, rubricId } = Object.fromEntries(new FormData(form))
    onMessage('')
    setSending(true)
    try {
      const { assignment } = await api(`/classes/${item.id}/assignments`, {
        title,
        rubricId,
      })
      onChange((old) => ({
        ...old,
        assignments: [...old.assignments, assignment],
      }))
      form.reset()
    } catch (error) {
      onMessage(error.message)
    }
    setSending(false)
  }

  // Deletes on the server, then drops the row from one of the class's lists.
  async function deleteFrom(list, id, path, question) {
    if (!window.confirm(question)) {
      return
    }
    onMessage('')
    try {
      await remove(path)
    } catch (error) {
      onMessage(error.message)
      if (error.status !== 404) {
        return
      }
    }
    onChange((old) => ({
      ...old,
      [list]: old[list].filter((row) => row.id !== id),
    }))
  }

  return (
    <section className="card class-card">
      <div className="class-head">
        <h2>{item.name}</h2>
        <p className="class-code">
          Class code: <strong>{item.code}</strong>
        </p>
        <button
          type="button"
          className="delete-button"
          aria-label={`Delete class ${item.name}`}
          title="Delete class"
          onClick={onDelete}
        >
          ✕
        </button>
      </div>

      <h3>Assignments</h3>
      {item.assignments.length === 0 && (
        <p className="class-note">No assignments yet.</p>
      )}
      <ul className="class-rows">
        {item.assignments.map((assignment) => (
          <li key={assignment.id}>
            <p className="class-row-text">
              <strong>{assignment.title}</strong>
              <small>Rubric: {assignment.rubric}</small>
            </p>
            <span>{assignment.submitted} submitted</span>
            <button
              type="button"
              className="delete-button"
              aria-label={`Delete assignment ${assignment.title}`}
              title="Delete assignment"
              onClick={() =>
                deleteFrom(
                  'assignments',
                  assignment.id,
                  `/assignments/${assignment.id}`,
                  `Delete ${assignment.title}? This cannot be undone.`,
                )
              }
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      {rubrics.length === 0 ? (
        <p className="class-note">
          Save a rubric on the Rubrics page to add assignments.
        </p>
      ) : (
        <form className="classes-form" onSubmit={handleAdd}>
          <label>
            New assignment
            <input
              name="title"
              required
              maxLength={100}
              placeholder="Essay 1"
            />
          </label>
          <label>
            Rubric
            <select name="rubricId">
              {rubrics.map((rubric) => (
                <option key={rubric.id} value={rubric.id}>
                  {rubric.title}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="button" disabled={sending}>
            Add assignment
          </button>
        </form>
      )}

      <h3>Students ({item.students.length})</h3>
      {item.students.length === 0 && (
        <p className="class-note">
          Nobody has joined yet. Share the class code with your students.
        </p>
      )}
      <ul className="class-students">
        {item.students.map((student) => (
          <li key={student.id}>
            {student.username}
            <button
              type="button"
              className="delete-button"
              aria-label={`Remove ${student.username}`}
              title="Remove from class"
              onClick={() =>
                deleteFrom(
                  'students',
                  student.id,
                  `/classes/${item.id}/students/${student.id}`,
                  `Remove ${student.username} from ${item.name}? Files they already submitted are kept.`,
                )
              }
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ClassesPage() {
  // null until both lists have loaded.
  const [data, setData] = useState(null)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    Promise.all([api('/classes'), api('/rubrics')])
      .then(([{ classes }, { rubrics }]) => setData({ classes, rubrics }))
      .catch((error) => setMessage(error.message))
  }, [])

  function setClasses(update) {
    setData((current) => ({ ...current, classes: update(current.classes) }))
  }

  async function handleCreate(event) {
    event.preventDefault()
    const form = event.currentTarget
    setMessage('')
    setSending(true)
    try {
      const { class: added } = await api('/classes', {
        name: new FormData(form).get('name'),
      })
      setClasses((classes) => [...classes, added])
      form.reset()
    } catch (error) {
      setMessage(error.message)
    }
    setSending(false)
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete ${item.name}? This cannot be undone.`)) {
      return
    }
    setMessage('')
    try {
      await remove(`/classes/${item.id}`)
    } catch (error) {
      setMessage(error.message)
      if (error.status !== 404) {
        return
      }
    }
    setClasses((classes) => classes.filter((old) => old.id !== item.id))
  }

  return (
    <AppLayout active="#classes">
      <div className="classes">
        <PageHeader
          title="Classes"
          subtitle="Create a class, share its code with your students, and add assignments."
        />
        {data && (
          <form className="card classes-form" onSubmit={handleCreate}>
            <label>
              Class name
              <input
                name="name"
                required
                maxLength={100}
                placeholder="BSCS 3A"
              />
            </label>
            <button
              type="submit"
              className="button button--primary"
              disabled={sending}
            >
              Create class
            </button>
          </form>
        )}
        <p className="classes-message" role="status">
          {message || (data ? '' : 'Loading…')}
        </p>
        {data?.classes.map((item) => (
          <ClassCard
            key={item.id}
            item={item}
            rubrics={data.rubrics}
            onMessage={setMessage}
            onDelete={() => handleDelete(item)}
            onChange={(change) =>
              setClasses((classes) =>
                classes.map((old) => (old.id === item.id ? change(old) : old)),
              )
            }
          />
        ))}
      </div>
    </AppLayout>
  )
}

export default ClassesPage
