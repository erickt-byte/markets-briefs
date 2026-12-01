#!/usr/bin/env node
/**
 * check:brief — structural validation of today's brief markdown.
 */
import { existsSync } from 'node:fs'
import { luxDate } from './lib/lux-date.mjs'
import { readText } from './lib/io.mjs'
import { briefPath } from './lib/paths.mjs'

const REQUIRED_PATTERNS = [
  /^## Snapshot\b/m,
  /^## 1\.\s+Economic calendar/m,
  /^## 2\.\s+Major company/m,
  /^## 3\.\s+Geopolit/m,
  /^## 4\.\s+Likely client questions/m,
]

const FORBIDDEN = [
  /you should buy/i,
  /you should sell/i,
  /personalized (advice|recommendation)/i,
  /suitable for your portfolio/i,
]

function main() {
  const date = process.env.BRIEF_DATE || luxDate()
  const file = briefPath(date)
  const warnings = []
  const errors = []

  if (!existsSync(file)) {
    errors.push(`Missing brief for ${date}: ${file}`)
  } else {
    const md = readText(file) || ''
    if (md.trim().length < 200) errors.push('Brief is too short to be usable')
    const [y, m, d] = date.split('-')
    const monthName = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))).toLocaleString(
      'en-GB',
      { month: 'long', timeZone: 'UTC' },
    )
    const humanDate =
      md.includes(date) ||
      (md.includes(y) &&
        md.toLowerCase().includes(monthName.toLowerCase()) &&
        (md.includes(String(Number(d))) || md.includes(d)))
    if (!humanDate) warnings.push(`Brief body does not mention date ${date}`)
    for (const re of REQUIRED_PATTERNS) {
      if (!re.test(md)) errors.push(`Missing required heading matching: ${re}`)
    }
    for (const re of FORBIDDEN) {
      if (re.test(md)) errors.push(`Forbidden personalized-advice phrasing matched: ${re}`)
    }
  }

  for (const w of warnings) console.warn(`WARN: ${w}`)
  for (const e of errors) console.error(`FAIL: ${e}`)

  if (errors.length) {
    console.error(`check:brief failed (${errors.length} error(s))`)
    process.exitCode = 1
    return
  }
  console.log(`check:brief ok for ${date}${warnings.length ? ` (${warnings.length} warning(s))` : ''}`)
}

main()
