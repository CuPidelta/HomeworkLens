import { useEffect, useState } from 'react'
import { api, maxFileSize, uploadFile } from '../api.js'
import FileButton from '../components/files/FileButton.jsx'
import FileLink from '../components/files/FileLink.jsx'
import StatusBadge from '../components/files/StatusBadge.jsx'
import AppLayout from '../components/layout/AppLayout.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import './ClassesPage.css'

function AssignmentRow({ assignment }) {
  const [submission, setSubmission] = useState(assignment)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  let status = submission.status ?? 'missing'
  if (sending) {
    status = 'uploading'
  } else if (status === 'ready') {
    status = 'submitted'
  }
  // Once the checking has started, the file can't be replaced anymore.
  const canUpload = !submission.status || submission.status === 'ready'

  async function handleFiles([file]) {
    if (file.size > maxFileSize) {
      setMessage(`${file.name} is larger than 20 MB.`)
      return
    }
    setMessage('')
    setSending(true)
    try {
      const data = await uploadFile(
        file,
        `/assignments/${assignment.id}/submission`,
      )
      setSubmission(data.submission)
    } catch (error) {
      setMessage(error.message)
    }
    setSending(false)
  }

  return (
    <li>
      <div className="class-row-text">
        <strong>{assignment.title}</strong>
        <small>
          {submission.fileName ? (
            <FileLink id={submission.uploadId} name={submission.fileName} />
          ) : (
            'PDF, JPG or PNG, up to 20 MB'
          )}
        </small>
        <small className="class-row-problem" role="status">
          {message}
        </small>
      </div>
      <StatusBadge status={status} />
      {canUpload && (
        <FileButton
          label={`Choose a file for ${assignment.title}`}
          disabled={sending}
          onFiles={handleFiles}
        >
          {submission.status ? 'Replace file' : 'Upload file'}
        </FileButton>
      )}
    </li>
  )
}

function StudentClassesPage() {
  // null until the list has loaded.
  const [classes, setClasses] = useState(null)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    api('/joined-classes')
      .then((data) => setClasses(data.classes))
      .catch((error) => setMessage(error.message))
  }, [])

  async function handleJoin(event) {
    event.preventDefault()
    const form = event.currentTarget
    setMessage('')
    setSending(true)
    try {
      const joined = await api('/joined-classes', {
        code: new FormData(form).get('code'),
      })
      form.reset()
      setMessage(`You joined ${joined.class.name}.`)
      setClasses((await api('/joined-classes')).classes)
    } catch (error) {
      setMessage(error.message)
    }
    setSending(false)
  }

  let status = message
  if (!status && !classes) {
    status = 'Loading…'
  } else if (!status && classes.length === 0) {
    status = 'You have not joined a class yet.'
  }

  return (
    <AppLayout active="#classes">
      <div className="classes">
        <PageHeader
          eyebrow="STUDENT WORKSPACE"
          title="My classes"
          subtitle="Join a class with the code from your instructor, then upload your work."
        />
        <form className="card classes-form" onSubmit={handleJoin}>
          <label>
            Class code
            <input
              name="code"
              required
              maxLength={20}
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="6 letters and numbers"
            />
          </label>
          <button
            type="submit"
            className="button button--primary"
            disabled={sending || !classes}
          >
            Join class
          </button>
        </form>
        <p className="classes-message" role="status">
          {status}
        </p>
        {classes?.map((item) => (
          <section key={item.id} className="card class-card">
            <h2>{item.name}</h2>
            <p className="class-note">Instructor: {item.instructor}</p>
            {item.assignments.length === 0 && (
              <p className="class-note">No assignments yet.</p>
            )}
            <ul className="class-rows">
              {item.assignments.map((assignment) => (
                <AssignmentRow key={assignment.id} assignment={assignment} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AppLayout>
  )
}

export default StudentClassesPage
