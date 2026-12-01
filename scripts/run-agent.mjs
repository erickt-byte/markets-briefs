#!/usr/bin/env node
/**
 * Manual / orchestrated specialist runner.
 *
 * Default: print spec + validate existing output (never invents content).
 * --write : rebuild catalysts/risks/themes deterministically from evidence only.
 *           brief is never auto-written (Cursor / human follows agents/brief.md).
 *
 * On write failure: previous file is left untouched; exit 1.
 */
import { existsSync, renameSync, writeFileSync } from 'node:fs'
import { luxDate, luxNowIso } from './lib/lux-date.mjs'
import { readJson, readText } from './lib/io.mjs'
import { briefPath, evidencePath, paths } from './lib/paths.mjs'
import { dueAgents } from './lib/schedule.mjs'

const SPECS = {
  brief: {
    spec: 'agents/brief.md',
    output: (date) => briefPath(date),
    inputs: (date) => [
      evidencePath(date),
      paths.market,
      paths.sources,
    ],
  },
  catalysts: {
    spec: 'agents/catalysts.md',
    output: () => paths.catalysts,
    inputs: (date) => [evidencePath(date), paths.market, paths.sources, briefPath(date)],
  },
  risks: {
    spec: 'agents/risks.md',
    output: () => paths.risks,
    inputs: (date) => [evidencePath(date), paths.market, paths.sources, briefPath(date)],
  },
  themes: {
    spec: 'agents/themes.md',
    output: () => paths.themes,
    inputs: (date) => [evidencePath(date), paths.market, paths.sources, briefPath(date)],
  },
}

function validateBrief(file) {
  const md = readText(file)
  if (!md || md.trim().length < 200) return ['brief missing or too short']
  const errs = []
  for (const h of ['## Snapshot', '## 1. Economic calendar catalysts']) {
    if (!md.includes(h)) errs.push(`missing ${h}`)
  }
  return errs
}

function validateCatalysts(data) {
  const errs = []
  if (!data?.date || !Array.isArray(data.items)) errs.push('invalid catalysts schema')
  return errs
}

function validateRisks(data) {
  const errs = []
  if (!data?.date || !Array.isArray(data.items)) errs.push('invalid risks schema')
  for (const item of data?.items ?? []) {
    if (!['high', 'medium', 'low'].includes(item.severity)) {
      errs.push(`bad severity on ${item.id}`)
    }
    if (typeof item.score === 'number' || typeof item.riskScore === 'number') {
      errs.push(`numeric risk score forbidden on ${item.id}`)
    }
  }
  return errs
}

function validateThemes(data) {
  const errs = []
  if (!data?.date || !Array.isArray(data.items)) errs.push('invalid themes schema')
  return errs
}

function writeAtomic(path, contents) {
  const tmp = `${path}.tmp`
  writeFileSync(tmp, contents)
  renameSync(tmp, path)
}

function buildCatalysts(date, evidence, briefMd) {
  const items = []
  const notes = []
  for (const item of evidence?.items ?? []) {
    if (item.kind && item.kind !== 'catalyst' && item.kind !== 'calendar') continue
    if (!item.title && !item.claim) {
      notes.push(`Skipped evidence ${item.id}: no title/claim`)
      continue
    }
    items.push({
      id: `cat-${item.id}`,
      title: item.title || item.claim,
      when: item.when || item.asOf || date,
      status: item.status || 'scheduled',
      whyItMatters: item.whyItMatters || item.claim || 'See evidence pack.',
      evidenceIds: [item.id],
      figures: [item.figure, ...(item.figures ?? [])].filter((f) => f != null && f !== ''),
    })
  }
  if (!items.length && briefMd) {
    notes.push(
      'No catalyst-tagged evidence items; left items empty rather than inventing from prose.',
    )
  }
  return {
    date,
    updatedAt: luxNowIso(),
    timezone: 'Europe/Luxembourg',
    items,
    unverifiedNotes: notes,
  }
}

function buildRisks(date, evidence, briefMd) {
  const items = []
  const notes = []
  const hay = (briefMd || '').toLowerCase()
  for (const item of evidence?.items ?? []) {
    if (item.kind !== 'risk') continue
    const title = item.title || item.claim
    if (!title) {
      notes.push(`Skipped risk evidence ${item.id}: no title`)
      continue
    }
    const tokens = title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 5)
    const mentionedInBrief = tokens.some((t) => hay.includes(t))
    items.push({
      id: `risk-${item.id}`,
      title,
      severity: ['high', 'medium', 'low'].includes(item.severity)
        ? item.severity
        : 'medium',
      summary: item.summary || item.claim || title,
      evidenceIds: [item.id],
      mentionedInBrief,
    })
  }
  if (!items.length) {
    notes.push('No risk-tagged evidence; keeping empty items (will not invent).')
  }
  return {
    date,
    updatedAt: luxNowIso(),
    timezone: 'Europe/Luxembourg',
    items,
    unverifiedNotes: notes,
  }
}

function buildThemes(date, evidence, sources) {
  const items = []
  const notes = []
  const sourceIds = new Set((sources?.sources ?? []).map((s) => s.id))
  for (const item of evidence?.items ?? []) {
    if (item.kind !== 'theme') continue
    const title = item.title || item.claim
    if (!title) continue
    const themeSourceIds = (item.sourceIds ?? []).filter((id) => sourceIds.has(id))
    for (const id of item.sourceIds ?? []) {
      if (!sourceIds.has(id)) notes.push(`Dropped unknown sourceId ${id} from ${item.id}`)
    }
    items.push({
      id: `theme-${item.id}`,
      title,
      summary: item.summary || item.claim || title,
      evidenceIds: [item.id],
      sourceIds: themeSourceIds,
      figures: [item.figure, ...(item.figures ?? [])].filter((f) => f != null && f !== ''),
    })
  }
  if (!items.length) notes.push('No theme-tagged evidence; empty items (no invention).')
  return {
    date,
    updatedAt: luxNowIso(),
    timezone: 'Europe/Luxembourg',
    items,
    unverifiedNotes: notes,
  }
}

function printHelp(name, date) {
  const cfg = SPECS[name]
  console.log(`Agent: ${name}`)
  console.log(`Spec: ${cfg.spec}`)
  console.log(`Output: ${cfg.output(date)}`)
  console.log('Allowed inputs:')
  for (const p of cfg.inputs(date)) {
    console.log(`- ${p}${existsSync(p) ? '' : ' (missing)'}`)
  }
  console.log('Hard rules: only supplied evidence; never invent figures/dates/URLs; unconfirmed or omit; no personalized recommendations; no numeric risk scores.')
}

async function main() {
  const args = process.argv.slice(2)
  const name = args.find((a) => !a.startsWith('-'))
  const doWrite = args.includes('--write')
  const force = args.includes('--force')
  const date = process.env.BRIEF_DATE || luxDate()

  if (!name || !SPECS[name]) {
    console.error(
      'Usage: node scripts/run-agent.mjs <brief|catalysts|risks|themes> [--write] [--force]',
    )
    process.exitCode = 1
    return
  }

  const { due, skipped, weekday } = dueAgents()
  if (skipped.includes(name) && !force) {
    console.log(
      `Agent "${name}" not due on ${weekday} (Europe/Luxembourg). Keeping previous output. Due today: ${due.join(', ') || '(none)'}. Pass --force to run anyway.`,
    )
    printHelp(name, date)
    return
  }

  printHelp(name, date)
  const out = SPECS[name].output(date)

  if (name === 'brief') {
    if (doWrite) {
      console.error(
        'brief --write is disabled. Follow agents/brief.md (Cursor/human). Will not invent a brief.',
      )
      process.exitCode = 1
      return
    }
    const errs = existsSync(out) ? validateBrief(out) : ['output file missing']
    if (errs.length) {
      console.error(`Validation failed: ${errs.join('; ')}`)
      process.exitCode = 1
      return
    }
    console.log(`Validated ${out}`)
    return
  }

  if (doWrite) {
    const evidence = readJson(evidencePath(date))
    if (!evidence) {
      console.error(
        `Cannot write ${name}: missing evidence/${date}.json — keeping previous file if any.`,
      )
      process.exitCode = 1
      return
    }
    const briefMd = readText(briefPath(date))
    const sources = readJson(paths.sources)
    let payload
    try {
      if (name === 'catalysts') payload = buildCatalysts(date, evidence, briefMd)
      else if (name === 'risks') payload = buildRisks(date, evidence, briefMd)
      else if (name === 'themes') payload = buildThemes(date, evidence, sources)
      writeAtomic(out, `${JSON.stringify(payload, null, 2)}\n`)
      console.log(`Wrote ${out} (${payload.items.length} item(s))`)
    } catch (err) {
      console.error(
        `Write failed for ${name}; previous file retained. ${err instanceof Error ? err.message : err}`,
      )
      process.exitCode = 1
      return
    }
  }

  if (!existsSync(out)) {
    console.error(`Output missing: ${out}`)
    process.exitCode = 1
    return
  }

  const data = readJson(out)
  const errs =
    name === 'catalysts'
      ? validateCatalysts(data)
      : name === 'risks'
        ? validateRisks(data)
        : validateThemes(data)
  if (errs.length) {
    console.error(`Validation failed: ${errs.join('; ')}`)
    process.exitCode = 1
    return
  }
  console.log(`Validated ${out} (updatedAt ${data.updatedAt})`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
