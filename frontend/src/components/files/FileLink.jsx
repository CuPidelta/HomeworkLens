import './files.css'

// Opens an uploaded file in a new tab.
function FileLink({ id, name }) {
  return (
    <a
      className="file-link"
      href={`/api/uploads/${id}/file`}
      target="_blank"
      rel="noreferrer"
      title={`Open ${name}`}
    >
      {name}
    </a>
  )
}

export default FileLink
