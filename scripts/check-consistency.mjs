#!/usr/bin/env node
/**
 * check:consistency
 * - WARN/FAIL if high-severity risk is not reflected in today's brief
 * - WARN/FAIL if theme cites source/figure not present in evidence or market.json
 *
 * Exit 1 on FAIL. WARN-only stays exit 0 unless STRICT=1.
 */
import { luxDate } from './lib/lux-date.mjs'
import { readJson, readText } from './lib/io.mjs'
import { briefPath, evidencePath, paths } from './lib/paths.mjs'

const STRICT = process.env.STRICT === '1'

function collectMarketFigures(market) {
  const figures = new Set()
  for (const inst of market?.instruments ?? []) {
    if (inst.last != null) figures.add(String(inst.last))
    if (inst.changePct != null) figures.add(String(inst.changePct))
    if (inst.symbol) figures.add(String(inst.symbol))
  }
  return figures
}

function collectEvidenceFigures(evidence) {
  const figures = new Set()
  const ids = new Set()
  for (const item of evidence?.items ?? []) {
    if (item.id) ids.add(item.id)
    if (item.figure != null && item.figure !== '') figures.add(String(item.figure))
    for (const f of item.figures ?? []) figures.add(String(f))
  }
  return { figures, ids }
}

function main() {
  const date = process.env.BRIEF_DATE || luxDate()
  const warnings = []
  const errors = []

  const briefMd = readText(briefPath(date)) || ''
  const risks = readJson(paths.risks)
  const themes = readJson(paths.themes)
  const evidence = readJson(evidencePath(date))
  const market = readJson(paths.market)
  const sources = readJson(paths.sources)
  const sourceIds = new Set((sources?.sources ?? []).map((s) => s.id))

  const { figures: evidenceFigures, ids: evidenceIds } = collectEvidenceFigures(evidence)
  const marketFigures = collectMarketFigures(market)
  const allowedFigures = new Set([...evidenceFigures, ...marketFigures])

  // High risks must appear in today's brief
  if (risks?.items?.length) {
    for (const risk of risks.items) {
      if (risk.severity !== 'high') continue
      const hay = briefMd.toLowerCase()
      const titleHit = risk.title && hay.includes(String(risk.title).toLowerCase())
      const idHit = risk.id && hay.includes(String(risk.id).toLowerCase())
      // token overlap: require at least one distinctive word from title (≥5 chars)
      const tokens = String(risk.title || '')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 5)
      const tokenHit = tokens.some((t) => hay.includes(t))
      const flagged = risk.mentionedInBrief === true
      if (!(titleHit || idHit || tokenHit || (flagged && tokenHit))) {
        const msg = `High risk "${risk.title}" (${risk.id}) not found in today's brief`
        // If agent marked mentionedInBrief false/undefined → fail; if true but weak match → warn
        if (risk.mentionedInBrief === true && !titleHit && !tokenHit) {
          warnings.push(`${msg} (mentionedInBrief=true but weak textual match)`)
        } else {
          errors.push(msg)
        }
      }
    }
  } else {
    warnings.push('No risks.json items to consistency-check')
  }

  // Themes: sources and figures must be grounded
  if (themes?.items?.length) {
    for (const theme of themes.items) {
      for (const sid of theme.sourceIds ?? []) {
        if (!sourceIds.has(sid)) {
          errors.push(`Theme "${theme.title}" cites unknown sourceId "${sid}"`)
        }
      }
      for (const eid of theme.evidenceIds ?? []) {
        if (evidence && !evidenceIds.has(eid)) {
          errors.push(`Theme "${theme.title}" cites unknown evidenceId "${eid}"`)
        }
      }
      for (const fig of theme.figures ?? []) {
        const s = String(fig)
        const grounded =
          allowedFigures.has(s) ||
          [...allowedFigures].some((a) => a.includes(s) || s.includes(a)) ||
          (evidence && JSON.stringify(evidence).includes(s)) ||
          (market && JSON.stringify(market).includes(s))
        if (!grounded) {
          errors.push(
            `Theme "${theme.title}" cites figure "${fig}" not found in evidence/${date}.json or market.json`,
          )
        }
      }
    }
  } else {
    warnings.push('No themes.json items to consistency-check')
  }

  for (const w of warnings) console.warn(`WARN: ${w}`)
  for (const e of errors) console.error(`FAIL: ${e}`)

  if (errors.length) {
    console.error(`check:consistency failed (${errors.length} error(s))`)
    process.exitCode = 1
    return
  }
  if (STRICT && warnings.length) {
    console.error(`check:consistency strict mode: ${warnings.length} warning(s)`)
    process.exitCode = 1
    return
  }
  console.log(
    `check:consistency ok${warnings.length ? ` (${warnings.length} warning(s))` : ''}`,
  )
}

main()
