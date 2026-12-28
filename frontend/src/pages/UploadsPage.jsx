import { useState } from 'react'
import AppLayout from '../components/layout/AppLayout.jsx'
import './UploadsPage.css'

const acceptedTypes = ['PDF', 'JPG', 'JPEG', 'PNG']

const statuses = {
  ready: 'Ready',
  processed: 'Processed',
  processing: 'Processing...',
  unreadable: 'Unreadable: retake photo',
  rejected: 'Rejected: unsupported format',
}

// Sample rows from the design, shown until the user adds a file.
const sampleUploads = [
  {
    id: 1,
    student: 'S-001',
    name: 'S-001_essay.pdf',
    type: 'PDF',
    status: 'processed',
  },
  {
    id: 2,
    student: 'S-002',
    name: 'S-002_page1.jpg',
    type: 'JPG',
    status: 'processing',
  },
  {
    id: 3,
    student: 'S-003',
    name: 'S-002_scan.png',
    type: 'PNG',
    status: 'unreadable',
  },
  {
    id: 4,
    student: 'S-004',
    name: 'S-004_report.docx',
    type: 'DOCX',
    status: 'rejected',
  },
]

function describeFile(file, id) {
  const dot = file.name.lastIndexOf('.')
  const type = dot > 0 ? file.name.slice(dot + 1).toUpperCase() : '—'

  return {
    id,
    file,
    // Student codes come from file names such as "S-001_essay.pdf".
    student: file.name.match(/^S-\d+/i)?.[0].toUpperCase() ?? '—',
    name: file.name,
    type,
    status: acceptedTypes.includes(type) ? 'ready' : 'rejected',
  }
}

function UploadsPage() {
  const [uploads, setUploads] = useState([])
  const [dragging, setDragging] = useState(false)
  const [mode, setMode] = useState('multimodal')
  const [message, setMessage] = useState('')

  const rows = uploads.length > 0 ? uploads : sampleUploads

  function addFiles(fileList) {
    const files = [...fileList]
    setMessage('')
    setUploads((current) => [
      ...current,
      ...files.map((file, index) =>
        describeFile(file, current.length + index + 1),
      ),
    ])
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

    if (!uploads.some((upload) => upload.status === 'ready')) {
      setMessage('Add at least one PDF, JPG or PNG file first.')
      return
    }

    // TODO: send the files, rubric and mode to the backend once it has a route.
    setMessage('Analysis is not connected to the server yet.')
  }

  return (
    <AppLayout active="#uploads">
      <div className="uploads">
        <h1>Upload assignments</h1>
        <p className="uploads-hint">
          PDF, JPG/JPEG or PNG, Other formats are rejected.
        </p>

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
            <p className="drop-title">Drag and drop files here</p>
            <p>or choose files from your computer</p>
            <label className="drop-browse">
              Browse files
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleBrowse}
              />
            </label>
          </section>

          <form className="analysis" onSubmit={handleSubmit}>
            <label className="analysis-rubric">
              Rubric
              <select name="rubric">
                <option>Essay rubric (sample)</option>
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
            <button type="submit">Start analysis</button>
          </form>
        </div>

        <p className="uploads-message" role="status">
          {message}
        </p>

        <section className="uploads-files" aria-label="Uploaded files">
          <table>
            <thead>
              <tr>
                <th scope="col">STUDENT CODE</th>
                <th scope="col">FILE</th>
                <th scope="col">TYPE</th>
                <th scope="col">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="file-student">{row.student}</td>
                  <td className="file-name">{row.name}</td>
                  <td>{row.type}</td>
                  <td className="file-status">
                    <span className={`status status--${row.status}`}>
                      {statuses[row.status]}
                    </span>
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
