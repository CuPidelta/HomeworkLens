import { useState } from 'react'
import samplePage from '../assets/results/sample-page.png'
import AppLayout from '../components/layout/AppLayout.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import './ResultsPage.css'

// Sample result from the design, until the backend can provide one.
const sampleResult = [
  {
    id: 1,
    criterion: 'Thesis and focus',
    score: '18',
    max: 20,
    comment:
      'The central claim is clear and returns in the conclusion. Narrow it a little so the paragraphs stay on one argument.',
  },
  {
    id: 2,
    criterion: 'Organization',
    score: '16',
    max: 20,
    comment:
      'Paragraphs follow a sensible order. Transition between sections 2 and 3 are abrupt.',
  },
  {
    id: 3,
    criterion: 'Evidence and support',
    score: '15',
    max: 20,
    comment:
      'Most claims have support. The second paragraph needs a specific example.',
  },
  {
    id: 4,
    criterion: 'Grammar and mechanics',
    score: '14',
    max: 20,
    comment: 'A few run-on sentences and comma splices on page 2.',
  },
  {
    id: 5,
    criterion: 'Clarity of expression',
    score: '15',
    max: 20,
    comment:
      'Language is readable. Replace repeated phrases to sharpen the tone.',
  },
]

function ResultsPage() {
  const [items, setItems] = useState(sampleResult)
  const [message, setMessage] = useState('')

  const total = items.reduce((sum, item) => sum + Number(item.score), 0)
  const maxTotal = items.reduce((sum, item) => sum + item.max, 0)
  const scoresEdited = items.some(
    (item, index) => item.score !== sampleResult[index].score,
  )

  function updateItem(id, event) {
    const { name, value } = event.target
    setMessage('')
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, [name]: value } : item,
      ),
    )
  }

  function handleSubmit(event) {
    event.preventDefault()
    // TODO: save or release the result once the backend has a results route.
    setMessage(
      event.nativeEvent.submitter?.value === 'release'
        ? 'Not released. Releasing to students is not connected to the server yet.'
        : 'Kept until you leave this page. Saving to the server is not connected yet.',
    )
  }

  return (
    <AppLayout active="#results">
      <div className="results">
        <PageHeader
          title="S-001_essay.pdf"
          subtitle="Essay rubric (sample) · Multimodal mode · Sample data"
        >
          <p className="results-badge">Awaiting review</p>
        </PageHeader>

        <div className="results-body">
          <figure className="card results-page">
            <h2>Submission preview</h2>
            <img src={samplePage} alt="Page 1 of the assignment" />
            <figcaption>Page 1 of 2</figcaption>
          </figure>

          <form onSubmit={handleSubmit}>
            <section className="results-total">
              <div>
                <p>{scoresEdited ? 'Edited total' : 'AI-suggested total'}</p>
                <p className="results-sum">
                  <strong>{total}</strong> / {maxTotal}
                </p>
              </div>
              <p className="results-note">
                Edit any score or comment before releasing it to the
                student.
              </p>
            </section>

            {items.map((item) => (
              <section key={item.id} className="card result-card">
                <h2>{item.criterion}</h2>
                <label className="result-score">
                  <input
                    type="number"
                    name="score"
                    min="0"
                    max={item.max}
                    required
                    aria-label={`${item.criterion} score out of ${item.max}`}
                    value={item.score}
                    onChange={(event) => updateItem(item.id, event)}
                  />
                  / {item.max}
                </label>
                <textarea
                  name="comment"
                  aria-label={`${item.criterion} comment`}
                  value={item.comment}
                  onChange={(event) => updateItem(item.id, event)}
                />
              </section>
            ))}

            <div className="results-actions">
              <p role="status">{message}</p>
              <button
                type="submit"
                value="save"
                className="button results-save"
              >
                Save edits
              </button>
              <button
                type="submit"
                value="release"
                className="button button--primary results-release"
              >
                Approve and release
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  )
}

export default ResultsPage
