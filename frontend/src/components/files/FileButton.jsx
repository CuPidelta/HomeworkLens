import './files.css'

// The real file input lies invisibly on top, so keyboards and dropping work.
function FileButton({ children, label, multiple, disabled, onFiles }) {
  function handleChange(event) {
    const files = [...event.target.files]
    // Lets the same file be chosen again.
    event.target.value = ''
    if (files.length > 0) {
      onFiles(files)
    }
  }

  return (
    <label className="button file-button">
      {children}
      <input
        type="file"
        aria-label={label}
        multiple={multiple}
        disabled={disabled}
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={handleChange}
      />
    </label>
  )
}

export default FileButton
