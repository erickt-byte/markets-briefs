import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatBriefDate, loadBriefIndex } from '../loadBriefs'
import type { BriefMeta } from '../types'

export function BriefList() {
  const [briefs, setBriefs] = useState<BriefMeta[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadBriefIndex()
      .then((items) => {
        if (!cancelled) setBriefs(items)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load briefs')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="page page-list">
      <header className="hero">
        <p className="hero-kicker">Weekday mornings · Europe/Luxembourg</p>
        <h1 className="brand">Markets Briefs</h1>
        <p className="hero-lede">
          Read-only daily markets and client briefings — calendar, company news,
          geopolitics, and likely client Q&amp;As.
        </p>
      </header>

      <p className="status-link-row">
        <Link className="status-link" to="/status">
          Last run status →
        </Link>
      </p>

      <section className="brief-section" aria-labelledby="briefs-heading">
        <h2 id="briefs-heading" className="section-title">
          Latest briefs
        </h2>

        {error && <p className="state state-error">{error}</p>}
        {!error && briefs === null && <p className="state">Loading briefs…</p>}
        {!error && briefs !== null && briefs.length === 0 && (
          <p className="state">No briefs yet.</p>
        )}

        {briefs && briefs.length > 0 && (
          <ul className="brief-list">
            {briefs.map((brief) => (
              <li key={brief.date}>
                <Link className="brief-link" to={`/brief/${brief.date}`}>
                  <time dateTime={brief.date}>{formatBriefDate(brief.date)}</time>
                  <span className="brief-title">{brief.title}</span>
                  <span className="brief-teaser">{brief.teaser}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
