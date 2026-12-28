import { useState } from 'react'
import dash from '../assets/evaluation/dash.png'
import AppLayout from '../components/layout/AppLayout.jsx'
import './EvaluationPage.css'

const metrics = [
  { key: 'mae', label: 'MAE', note: 'Lower is closer to the instructor' },
  {
    key: 'spearman',
    label: 'Spearman’s rank',
    note: 'Higher is closer ranking',
  },
  { key: 'icc', label: 'ICC', note: 'Higher is more consistent' },
  {
    key: 'processed',
    label: 'Processing success',
    note: 'Files fully processed',
  },
]

// Each measure has its own scale, so a full bar means "max" for that row only.
const comparisons = [
  { key: 'mae', label: 'MAE', max: 100 },
  { key: 'spearman', label: 'Spearman’s rank', max: 1 },
  { key: 'icc', label: 'ICC', max: 1 },
  { key: 'feedback', label: 'Feedback quality (1-5)', max: 5 },
]

const modes = [
  { key: 'multimodal', label: 'Multimodal', legend: 'Multimodal (top bar)' },
  { key: 'text', label: 'Text-only', legend: 'Text-only (bottom bar)' },
]

const errorTypes = [
  { key: 'ocr', label: 'OCR errors' },
  { key: 'scoring', label: 'Scoring errors' },
  { key: 'feedback', label: 'Feedback-generation errors' },
]

function Value({ value }) {
  return value ?? <img src={dash} alt="No value yet" />
}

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
        <header className="evaluation-header">
          <div>
            <h1>Evaluation dashboard</h1>
            <p>
              AI-human agreement, multimodal vs. text only, and error counts.
              Values appear after evaluation runs.
            </p>
          </div>
          <div className="evaluation-export">
            <button type="button" onClick={handleExport}>
              Export Result
            </button>
            <p role="status">{message}</p>
          </div>
        </header>

        <dl className="metric-cards">
          {metrics.map((metric) => (
            <div key={metric.key}>
              <dt>{metric.label}</dt>
              <dd className="metric-value">
                <Value value={evaluation?.metrics[metric.key]} />
              </dd>
              <dd className="metric-note">{metric.note}</dd>
            </div>
          ))}
        </dl>

        <div className="evaluation-panels">
          <section className="compare">
            <h2>Multimodal vs. Text-only</h2>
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
                  {mode.legend}
                </li>
              ))}
            </ul>
          </section>

          <section className="errors">
            <h2>Error frequency</h2>
            <table>
              <thead>
                <tr>
                  <th scope="col">TYPE</th>
                  <th scope="col">COUNT</th>
                  <th scope="col">%</th>
                </tr>
              </thead>
              <tbody>
                {errorTypes.map((type) => (
                  <tr key={type.key}>
                    <th scope="row">{type.label}</th>
                    <td>
                      <Value value={evaluation?.errors[type.key].count} />
                    </td>
                    <td>
                      <Value value={evaluation?.errors[type.key].percent} />
                    </td>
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
