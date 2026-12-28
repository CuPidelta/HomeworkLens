import './files.css'

const labels = {
  uploading: 'Uploading...',
  failed: 'Upload failed',
  deleting: 'Deleting...',
  missing: 'Not submitted',
  submitted: 'Submitted',
  ready: 'Ready',
  processed: 'Processed',
  processing: 'Processing...',
  unreadable: 'Unreadable: retake photo',
  rejected: 'Rejected: unsupported format',
}

function StatusBadge({ status }) {
  return <span className={`status status--${status}`}>{labels[status]}</span>
}

export default StatusBadge
