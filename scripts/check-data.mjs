#!/usr/bin/env node
/**
 * check:data — validate market.json, sources.json, evidence, agent JSON outputs.
 */
import { existsSync, readdirSync } from 'node:fs'
import { luxDate } from './lib/lux-date.mjs'
import { readJson } from './lib/io.mjs'
import { evidencePath, paths } from './lib/paths.mjs'

function fail(msg, errors) {
  errors.push(msg)
}

function main() {
  const date = process.env.BRIEF_DATE || luxDate()
  const errors = []
  const warnings = []

  const market = readJson(paths.market)
  if (!market) fail('Missing public/market.json', errors)
  else {
    if (!Array.isArray(market.instruments) || market.instruments.length === 0) {
      fail('market.json has no instruments', errors)
    }
    for (const inst of market.instruments ?? []) {
      if (typeof inst.last !== 'number') fail(`market instrument ${inst.symbol} missing numeric last`, errors)
      if (inst.sourceUrl && !/^https?:\/\//i.test(inst.sourceUrl)) {
        fail(`market instrument ${inst.symbol} has non-URL sourceUrl`, errors)
      }
    }
  }

  const sources = readJson(paths.sources)
  if (!sources?.sources?.length) fail('Missing or empty sources.json', errors)

  const evidence = readJson(evidencePath(date))
  if (!evidence) warnings.push(`No evidence file for ${date} (${evidencePath(date)})`)
  else if (!Array.isArray(evidence.items)) fail('evidence.items must be an array', errors)

  for (const [label, path, requiredKeys] of [
    ['catalysts', paths.catalysts, ['date', 'updatedAt', 'items']],
    ['risks', paths.risks, ['date', 'updatedAt', 'items']],
    ['themes', paths.themes, ['date', 'updatedAt', 'items']],
  ]) {
    if (!existsSync(path)) {
      warnings.push(`Optional output missing: ${label} (${path})`)
      continue
    }
    const data = readJson(path)
    for (const key of requiredKeys) {
      if (data?.[key] === undefined) fail(`${label}.json missing ${key}`, errors)
    }
    if (label === 'risks') {
      for (const item of data.items ?? []) {
        if (!['high', 'medium', 'low'].includes(item.severity)) {
          fail(`risks item ${item.id} has invalid severity`, errors)
        }
        if (typeof item.score === 'number' || typeof item.riskScore === 'number') {
          fail(`risks item ${item.id} has numeric risk score (forbidden)`, errors)
        }
      }
    }
  }

  // Evidence directory should only hold dated JSON
  if (existsSync(paths.evidenceDir)) {
    for (const name of readdirSync(paths.evidenceDir)) {
      if (name === '.gitkeep') continue
      if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(name)) {
        warnings.push(`Unexpected evidence file name: ${name}`)
      }
    }
  }

  for (const w of warnings) console.warn(`WARN: ${w}`)
  for (const e of errors) console.error(`FAIL: ${e}`)
  if (errors.length) {
    console.error(`check:data failed (${errors.length} error(s))`)
    process.exitCode = 1
    return
  }
  console.log(`check:data ok${warnings.length ? ` (${warnings.length} warning(s))` : ''}`)
}

main()
