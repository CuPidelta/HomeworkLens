import { useState } from 'react'
import AppLayout from '../components/layout/AppLayout.jsx'
import PageHeader from '../components/layout/PageHeader.jsx'
import './EvaluationPage.css'

const metrics = [
  { key: 'mae', label: 'MAE', note: 'Lower means scores are closer.' },
  {
    key: 'spearman',
    label: 'Spearman’s rank',
    note: 'Higher means closer rankings.',
  },
  { key: 'icc', label: 'ICC', note: 'Higher means greater agreement.' },
  {
    key: 'processed',
    label: 'Processing success',
    note: 'Share of files fully processed.',
  },
]

// Each measure has its own scale, so a full bar means "max" for that row only.
const comparisons = [
  { key: 'mae', label: 'MAE', max: 100 },
  { key: 'spearman', label: 'Spearman’s rank', max: 1 },
  { key: 'icc', label: 'ICC', max: 1 },
  { key: 'feedback', label: 'Feedback quality (1–5)', max: 5 },
]

const modes = [
  { key: 'multimodal', label: 'Multimodal' },
  { key: 'text', label: 'Text-only' },
]

const errorTypes = [
  { key: 'ocr', label: 'OCR errors' },
  { key: 'scoring', label: 'Scoring errors' },
  { key: 'feedback', label: 'Feedback-generation errors' },
]

function Bar({ mode, measure, value }) {
  const hasValue = value != null
  const label = `${mode.label}, ${measure.label}: ${value ?? 'no value yet'}`

  return (
    <div className="compare-bar" role="img" aria-label={label} title={label}>
      <div className="compare-track">
        {hasValue && (
          <div
            className={`compare-fill compare-fill--${mode.key}`}
            style={{ width: `${(value / measure.max) * 100}%` }}
          />
        )}
      </div>
      {hasValue && <span>{value}</span>}
    </div>
  )
}

// TODO: load the evaluation from the backend once it has a route.
// Expected shape: { metrics, multimodal, text, errors }, keyed as above.
function EvaluationPage({ evaluation }) {
  const [message, setMessage] = useState('')

  function handleExport() {
    setMessage(
      evaluation
        ? 'Export is not connected yet.'
        : 'There are no results to export yet.',
    )
  }

  return (
    <AppLayout active="#evaluation">
      <div className="evaluation">
        <PageHeader
          title="Evaluation dashboard"
          subtitle="Track AI–instructor agreement, compare analysis modes, and review processing errors."
        >
          <div className="evaluation-export">
            <button type="button" className="button" onClick={handleExport}>
              Export results
            </button>
            <p role="status">{message}</p>
          </div>
        </PageHeader>

        {!evaluation && (
          <p className="evaluation-status">
            No evaluation results yet. Metrics and export become available after
            an evaluation run.
          </p>
        )}

        <dl className="metric-cards">
          {metrics.map((metric) => (
            <div key={metric.key} className="card">
              <dt>{metric.label}</dt>
              <dd className="metric-value">
                {evaluation?.metrics[metric.key] ?? '—'}
              </dd>
              <dd className="metric-note">{metric.note}</dd>
            </div>
          ))}
        </dl>

        <div className="evaluation-panels">
          <section className="card compare">
            <h2>Multimodal vs. text-only</h2>
            {!evaluation && (
              <p className="panel-note">No comparison data yet.</p>
            )}
            <ul className="compare-rows">
              {comparisons.map((measure) => (
                <li key={measure.key}>
                  <span>{measure.label}</span>
                  <div>
                    {modes.map((mode) => (
                      <Bar
                        key={mode.key}
                        mode={mode}
                        measure={measure}
                        value={evaluation?.[mode.key][measure.key]}
                      />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <ul className="compare-legend">
              {modes.map((mode) => (
                <li key={mode.key}>
                  <span className={`compare-fill--${mode.key}`} />
                  {mode.label}
                </li>
              ))}
            </ul>
          </section>

          <section className="card errors">
            <h2>Error frequency</h2>
            {!evaluation && (
              <p className="panel-note">
                Counts appear after an evaluation run.
              </p>
            )}
            <table>
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Count</th>
                  <th scope="col">%</th>
                </tr>
              </thead>
              <tbody>
                {errorTypes.map((type) => (
                  <tr key={type.key}>
                    <th scope="row">{type.label}</th>
                    <td>{evaluation?.errors[type.key].count ?? '—'}</td>
                    <td>{evaluation?.errors[type.key].percent ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </AppLayout>
  )
}

export default EvaluationPage
