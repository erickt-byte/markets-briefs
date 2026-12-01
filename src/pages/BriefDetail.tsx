import { marked } from 'marked'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  formatBriefDate,
  loadBriefIndex,
  loadBriefMarkdown,
} from '../loadBriefs'
import type { BriefMeta } from '../types'

export function BriefDetail() {
  const { date = '' } = useParams()
  const [meta, setMeta] = useState<BriefMeta | null>(null)
  const [html, setHtml] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const index = await loadBriefIndex()
        const found = index.find((b) => b.date === date)
        if (!found) {
          throw new Error(`No brief for ${date}`)
        }
        const markdown = await loadBriefMarkdown(found.file)
        const rendered = await marked.parse(markdown)
        if (!cancelled) {
          setMeta(found)
          setHtml(rendered)
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load brief')
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [date])

  return (
    <div className="page page-detail">
      <nav className="detail-nav">
        <Link to="/" className="back-link">
          ← All briefs
        </Link>
        <span className="brand-mark">Markets Briefs</span>
      </nav>

      {error && <p className="state state-error">{error}</p>}
      {!error && html === null && <p className="state">Loading brief…</p>}

      {meta && html && (
        <article className="brief-article">
          <header className="article-header">
            <time dateTime={meta.date}>{formatBriefDate(meta.date)}</time>
            <h1>{meta.title}</h1>
          </header>
          <div
            className="markdown-body"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </article>
      )}
    </div>
  )
}
