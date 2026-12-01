#!/usr/bin/env node
/**
 * fetch:sources — validate curated public sources; refresh checkedAt.
 * No paid APIs. Does not invent URLs.
 */
import { luxNowIso } from './lib/lux-date.mjs'
import { readJson, writeJson } from './lib/io.mjs'
import { paths } from './lib/paths.mjs'

const DEFAULT_SOURCES = {
  updatedAt: null,
  timezone: 'Europe/Luxembourg',
  sources: [
    {
      id: 'eurostat',
      name: 'Eurostat',
      url: 'https://ec.europa.eu/eurostat',
      type: 'official',
    },
    {
      id: 'ecb',
      name: 'European Central Bank',
      url: 'https://www.ecb.europa.eu',
      type: 'official',
    },
    {
      id: 'federal-reserve',
      name: 'Board of Governors of the Federal Reserve System',
      url: 'https://www.federalreserve.gov',
      type: 'official',
    },
    {
      id: 'bls',
      name: 'U.S. Bureau of Labor Statistics',
      url: 'https://www.bls.gov',
      type: 'official',
    },
    {
      id: 'ism',
      name: 'Institute for Supply Management',
      url: 'https://www.ismworld.org',
      type: 'official',
    },
    {
      id: 'stooq',
      name: 'Stooq',
      url: 'https://stooq.com',
      type: 'market-data',
    },
    {
      id: 'reuters',
      name: 'Reuters',
      url: 'https://www.reuters.com',
      type: 'news',
    },
  ],
}

async function headOk(url) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'user-agent': 'markets-briefs-fetch/1.0' },
      signal: AbortSignal.timeout(12000),
    })
    if (res.ok || res.status === 405 || res.status === 403) return { ok: true, status: res.status }
    // Some sites block HEAD; try GET range-less with abort
    const get = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'user-agent': 'markets-briefs-fetch/1.0' },
      signal: AbortSignal.timeout(12000),
    })
    return { ok: get.ok || get.status === 403, status: get.status }
  } catch (err) {
    return { ok: false, status: null, error: err instanceof Error ? err.message : String(err) }
  }
}

async function main() {
  const existing = readJson(paths.sources) ?? DEFAULT_SOURCES
  const sources = existing.sources?.length ? existing.sources : DEFAULT_SOURCES.sources
  const notes = []
  const checked = []

  for (const src of sources) {
    if (!src.url || !src.id) {
      notes.push(`Skipped invalid source entry: ${JSON.stringify(src)}`)
      continue
    }
    const result = await headOk(src.url)
    checked.push({
      ...src,
      lastCheckedAt: luxNowIso(),
      reachable: result.ok,
      httpStatus: result.status,
      checkError: result.error ?? null,
    })
    if (!result.ok) {
      notes.push(
        `Could not verify ${src.id} (${src.url}): ${result.error ?? `HTTP ${result.status}`}`,
      )
    }
  }

  const payload = {
    updatedAt: luxNowIso(),
    timezone: 'Europe/Luxembourg',
    sources: checked,
    unverifiedNotes: notes,
  }

  writeJson(paths.sources, payload)
  console.log(`Wrote ${checked.length} source(s) to sources.json`)
  if (notes.length) {
    console.warn('Verification notes:')
    for (const n of notes) console.warn(`- ${n}`)
  }
  // Soft-fail only if every source failed
  if (checked.length && checked.every((s) => s.reachable === false)) {
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
