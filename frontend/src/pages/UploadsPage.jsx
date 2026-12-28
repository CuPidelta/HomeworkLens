import { useEffect, useState } from 'react'
import { api, deleteUpload, uploadFile } from '../api.js'
import AppLayout from '../components/layout/AppLayout.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import './UploadsPage.css'

const acceptedTypes = ['PDF', 'JPG', 'JPEG', 'PNG']
const maxFileSize = 20 * 1024 * 1024

const statuses = {
  uploading: 'Uploading...',
  failed: 'Upload failed',
  deleting: 'Deleting...',
  ready: 'Ready',
  processed: 'Processed',
  processing: 'Processing...',
  unreadable: 'Unreadable: retake photo',
  rejected: 'Rejected: unsupported format',
}

let lastLocalId = 0

// A row for a file that is not on the server yet.
function describeFile(file) {
  const dot = file.name.lastIndexOf('.')
  const type = dot > 0 ? file.name.slice(dot + 1).toUpperCase() : null

  return {
    id: `local-${++lastLocalId}`,
    // Student codes come from file names such as "S-001_essay.pdf".
    student: file.name.match(/^S-\d+/i)?.[0].toUpperCase() ?? null,
    name: file.name,
    type,
    status: acceptedTypes.includes(type) ? 'uploading' : 'rejected',
  }
}

function UploadsPage() {
  // null until the list has loaded.
  const [uploads, setUploads] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  // null until the user's rubrics have loaded.
  const [rubrics, setRubrics] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [mode, setMode] = useState('multimodal')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let ignore = false
    api('/uploads')
      .then((data) => !ignore && setUploads(data.uploads))
      .catch((error) => {
        if (!ignore) {
          setLoadFailed(true)
          setMessage(error.message)
        }
      })
    api('/rubrics')
      .then((data) => !ignore && setRubrics(data.rubrics))
      .catch((error) => !ignore && setMessage(error.message))
    return () => {
      ignore = true
    }
  }, [])

  let emptyText = 'No files uploaded yet.'
  if (!uploads) {
    emptyText = loadFailed
      ? 'Your files could not be loaded.'
      : 'Loading files…'
  }

  function replaceRow(id, changes) {
    setUploads((current) =>
      current.map((row) => (row.id === id ? { ...row, ...changes } : row)),
    )
  }

  async function addFiles(fileList) {
    if (!uploads) {
      return
    }

    const added = [...fileList].map((file) => ({
      file,
      row: describeFile(file),
    }))
    setMessage('')
    setUploads((current) => [...current, ...added.map(({ row }) => row)])

    // One at a time, so a big batch doesn't overload the server.
    for (const { file, row } of added) {
      if (row.status === 'rejected') {
        continue
      }
      if (file.size > maxFileSize) {
        replaceRow(row.id, { status: 'failed' })
        setMessage(`${file.name} is larger than 20 MB.`)
        continue
      }
      try {
        const { upload } = await uploadFile(file)
        replaceRow(row.id, upload)
      } catch (error) {
        replaceRow(row.id, {
          status: error.status === 415 ? 'rejected' : 'failed',
        })
        setMessage(error.message)
      }
    }
  }

  function removeRow(id) {
    setUploads((current) => current.filter((row) => row.id !== id))
  }

  async function handleDelete(row) {
    setMessage('')
    // Rejected and failed files were never stored, so there is nothing to lose.
    if (row.status === 'rejected' || row.status === 'failed') {
      removeRow(row.id)
      return
    }
    if (!window.confirm(`Delete ${row.name}? This cannot be undone.`)) {
      return
    }

    replaceRow(row.id, { status: 'deleting' })
    try {
      await deleteUpload(row.id)
      removeRow(row.id)
      setMessage(`${row.name} was deleted.`)
    } catch (error) {
      if (error.status === 404) {
        removeRow(row.id)
      } else {
        replaceRow(row.id, { status: row.status })
      }
      setMessage(error.message)
    }
  }

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    addFiles(event.dataTransfer.files)
  }

  function handleBrowse(event) {
    addFiles(event.target.files)
    // Lets the same file be chosen again.
    event.target.value = ''
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!uploads?.some((upload) => upload.status === 'ready')) {
      setMessage('Add at least one PDF, JPG or PNG file first.')
      return
    }

    if (!rubrics) {
      setMessage('Your rubrics could not be loaded. Refresh the page to retry.')
      return
    }
    if (rubrics.length === 0) {
      setMessage('Save a rubric on the Rubrics page first.')
      return
    }

    // TODO: start the analysis once the backend has a route for it. The chosen
    // rubric's id is in the form's "rubric" field.
    setMessage('Analysis is not connected to the server yet.')
  }

  return (
    <AppLayout active="#uploads">
      <div className="uploads">
        <PageHeader
          title="Upload assignments"
          subtitle="Upload PDF, JPG/JPEG, or PNG files, then choose a rubric and analysis mode."
        />

        <div className="uploads-top">
          <section
            className={dragging ? 'drop-zone is-dragging' : 'drop-zone'}
            aria-label="Add files"
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <span className="drop-chip" aria-hidden="true">
              UPLOAD
            </span>
            <p className="drop-title">Drag and drop files here</p>
            <p>or choose files from your computer</p>
            <label className="button drop-browse">
              Browse files
              <input
                type="file"
                multiple
                disabled={!uploads}
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleBrowse}
              />
            </label>
          </section>

          <form className="card analysis" onSubmit={handleSubmit}>
            <label className="analysis-rubric">
              Rubric
              <select name="rubric" disabled={!rubrics?.length}>
                {!rubrics?.length && (
                  <option>{rubrics ? 'No saved rubrics yet' : '—'}</option>
                )}
                {rubrics?.map((rubric) => (
                  <option key={rubric.id} value={rubric.id}>
                    {rubric.title}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Analysis mode</legend>
              <label>
                <input
                  type="radio"
                  name="mode"
                  value="multimodal"
                  checked={mode === 'multimodal'}
                  onChange={(event) => setMode(event.target.value)}
                />
                Multimodal: reads text and page images
              </label>
              <label>
                <input
                  type="radio"
                  name="mode"
                  value="text"
                  checked={mode === 'text'}
                  onChange={(event) => setMode(event.target.value)}
                />
                Text-only: baseline for comparison
              </label>
            </fieldset>
            <button type="submit" className="button button--primary">
              Start analysis
            </button>
          </form>
        </div>

        <p className="uploads-message" role="status">
          {message}
        </p>

        <section className="card uploads-files">
          <h2>Submission queue</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">Student code</th>
                <th scope="col">File</th>
                <th scope="col">Type</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {!uploads?.length && (
                <tr>
                  <td className="files-empty" colSpan={4}>
                    {emptyText}
                  </td>
                </tr>
              )}
              {uploads?.map((row) => (
                <tr key={row.id}>
                  <td className="file-student">{row.student ?? '—'}</td>
                  <td className="file-name">{row.name}</td>
                  <td>{row.type ?? '—'}</td>
                  <td className="file-status">
                    <div>
                      <span className={`status status--${row.status}`}>
                        {statuses[row.status]}
                      </span>
                      {row.status !== 'uploading' &&
                        row.status !== 'deleting' && (
                          <button
                            type="button"
                            className="delete-button"
                            aria-label={`Delete ${row.name}`}
                            title="Delete"
                            onClick={() => handleDelete(row)}
                          >
                            ✕
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </AppLayout>
  )
}

export default UploadsPage
