import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  formatStamp,
  loadAgentArtifacts,
  loadRunLog,
} from '../loadStatus'
import type { AgentArtifacts, RunLog } from '../types'

export function StatusPage() {
  const [log, setLog] = useState<RunLog | null>(null)
  const [artifacts, setArtifacts] = useState<AgentArtifacts | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([loadRunLog(), loadAgentArtifacts()])
      .then(([runLog, arts]) => {
        if (!cancelled) {
          setLog(runLog)
          setArtifacts(arts)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load status')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const last = log?.lastRun

  return (
    <div className="page page-status">
      <nav className="detail-nav">
        <Link to="/" className="back-link">
          ← All briefs
        </Link>
        <span className="brand-mark">Markets Briefs</span>
      </nav>

      <header className="status-header">
        <p className="hero-kicker">Operations</p>
        <h1 className="status-title">Run status</h1>
        <p className="hero-lede">
          Last orchestrator run and agent artifact timestamps (Europe/Luxembourg).
        </p>
      </header>

      {error && <p className="state state-error">{error}</p>}
      {!error && log === null && <p className="state">Loading status…</p>}

      {!error && log && (
        <>
          <section className="status-panel" aria-labelledby="last-run-heading">
            <h2 id="last-run-heading" className="section-title">
              Last run status
            </h2>
            {!last && (
              <p className="state">No orchestrator run recorded yet.</p>
            )}
            {last && (
              <div className="status-grid">
                <div>
                  <span className="status-label">Status</span>
                  <p className={`status-value status-${last.status}`}>
                    {last.status}
                  </p>
                </div>
                <div>
                  <span className="status-label">Brief date</span>
                  <p className="status-value">{last.date}</p>
                </div>
                <div>
                  <span className="status-label">Started</span>
                  <p className="status-value">{formatStamp(last.startedAt)}</p>
                </div>
                <div>
                  <span className="status-label">Finished</span>
                  <p className="status-value">{formatStamp(last.finishedAt)}</p>
                </div>
                <div>
                  <span className="status-label">Due agents</span>
                  <p className="status-value">
                    {last.dueAgents.join(', ') || '—'}
                  </p>
                </div>
                <div>
                  <span className="status-label">Skipped</span>
                  <p className="status-value">
                    {last.skippedAgents.join(', ') || '—'}
                  </p>
                </div>
              </div>
            )}

            {last?.failures?.length ? (
              <div className="status-failures">
                <h3 className="status-subtitle">Failures</h3>
                <ul>
                  {last.failures.map((f) => (
                    <li key={f.id}>
                      <strong>{f.id}</strong>: {f.detail}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {last?.steps?.length ? (
              <div className="status-steps">
                <h3 className="status-subtitle">Steps</h3>
                <ol className="step-list">
                  {last.steps.map((step) => (
                    <li key={`${step.id}-${step.status}`}>
                      <span className={`step-badge step-${step.status}`}>
                        {step.status}
                      </span>
                      <span className="step-id">{step.id}</span>
                      {step.detail ? (
                        <span className="step-detail">{step.detail}</span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </section>

          <section className="status-panel" aria-labelledby="artifacts-heading">
            <h2 id="artifacts-heading" className="section-title">
              Last updated
            </h2>
            <p className="status-note">
              Skipped agents keep their previous timestamps.
            </p>
            <ul className="artifact-list">
              <li>
                <span>Market</span>
                <time>{formatStamp(artifacts?.market?.asOf)}</time>
              </li>
              <li>
                <span>Catalysts</span>
                <time>{formatStamp(artifacts?.catalysts?.updatedAt)}</time>
              </li>
              <li>
                <span>Risks</span>
                <time>{formatStamp(artifacts?.risks?.updatedAt)}</time>
              </li>
              <li>
                <span>Themes</span>
                <time>{formatStamp(artifacts?.themes?.updatedAt)}</time>
              </li>
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
