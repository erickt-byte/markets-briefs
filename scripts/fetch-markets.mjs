#!/usr/bin/env node
/**
 * fetch:markets — free public quotes (no API key).
 * Primary: Yahoo Finance chart API (public). FX fallback: ECB daily XML / Frankfurter.
 * On total failure, keeps previous market.json and exits 1.
 */
import { renameSync } from 'node:fs'
import { luxNowIso } from './lib/lux-date.mjs'
import { readJson, writeJson } from './lib/io.mjs'
import { paths } from './lib/paths.mjs'

const UA = 'markets-briefs-fetch/1.0 (conversation-prep; +https://github.com/erickt-byte/markets-briefs)'

const INSTRUMENTS = [
  { yahoo: '^GSPC', symbol: 'SPX', name: 'S&P 500' },
  { yahoo: '^IXIC', symbol: 'COMP', name: 'Nasdaq Composite' },
  { yahoo: '^DJI', symbol: 'DJI', name: 'Dow Jones' },
  { yahoo: '^VIX', symbol: 'VIX', name: 'VIX' },
  { yahoo: 'EURUSD=X', symbol: 'EURUSD', name: 'EUR/USD', ecb: 'USD' },
  { yahoo: 'CL=F', symbol: 'CL', name: 'WTI crude (front)' },
]

async function fetchYahoo(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' } })
  if (!res.ok) throw new Error(`Yahoo ${symbol} HTTP ${res.status}`)
  const data = await res.json()
  const result = data?.chart?.result?.[0]
  const meta = result?.meta
  if (!meta?.regularMarketPrice && meta?.regularMarketPrice !== 0) {
    throw new Error(`Yahoo ${symbol} missing price`)
  }
  const last = Number(meta.regularMarketPrice)
  const changePct =
    meta.regularMarketChangePercent != null
      ? Number(Number(meta.regularMarketChangePercent).toFixed(3))
      : null
  const ts = meta.regularMarketTime
    ? new Date(meta.regularMarketTime * 1000).toISOString()
    : null
  return {
    last,
    changePct,
    currency: meta.currency ?? null,
    sessionAsOf: ts,
    source: 'yahoo-chart',
    sourceUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`,
  }
}

async function fetchEcbUsdPerEur() {
  const res = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', {
    headers: { 'user-agent': UA },
  })
  if (!res.ok) throw new Error(`ECB FX HTTP ${res.status}`)
  const xml = await res.text()
  const day = xml.match(/time='(\d{4}-\d{2}-\d{2})'/)
  const usd = xml.match(/currency='USD'\s+rate='([0-9.]+)'/)
  if (!usd) throw new Error('ECB FX missing USD')
  return {
    last: Number(usd[1]),
    changePct: null,
    currency: 'USD',
    sessionAsOf: day ? `${day[1]}T16:00:00+01:00` : null,
    source: 'ecb-eurofxref',
    sourceUrl: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',
  }
}

async function fetchFrankfurter() {
  const res = await fetch('https://api.frankfurter.app/latest?from=EUR&to=USD', {
    headers: { 'user-agent': UA },
  })
  if (!res.ok) throw new Error(`Frankfurter HTTP ${res.status}`)
  const data = await res.json()
  const last = Number(data?.rates?.USD)
  if (!Number.isFinite(last)) throw new Error('Frankfurter missing USD')
  return {
    last,
    changePct: null,
    currency: 'USD',
    sessionAsOf: data.date ? `${data.date}T00:00:00+01:00` : null,
    source: 'frankfurter',
    sourceUrl: 'https://www.frankfurter.app',
  }
}

async function quoteFor(item) {
  try {
    return await fetchYahoo(item.yahoo)
  } catch (yahooErr) {
    if (item.symbol === 'EURUSD') {
      try {
        return await fetchEcbUsdPerEur()
      } catch {
        return await fetchFrankfurter()
      }
    }
    throw yahooErr
  }
}

async function main() {
  const previous = readJson(paths.market)
  const instruments = []
  const errors = []

  for (const item of INSTRUMENTS) {
    try {
      const quote = await quoteFor(item)
      instruments.push({
        symbol: item.symbol,
        name: item.name,
        yahoo: item.yahoo,
        last: quote.last,
        changePct: quote.changePct,
        currency: quote.currency,
        sessionAsOf: quote.sessionAsOf,
        source: quote.source,
        sourceUrl: quote.sourceUrl,
      })
    } catch (err) {
      errors.push(`${item.symbol}: ${err instanceof Error ? err.message : err}`)
      const prior = previous?.instruments?.find((i) => i.symbol === item.symbol)
      if (prior) instruments.push({ ...prior, stale: true })
    }
  }

  if (instruments.length === 0) {
    console.error('fetch:markets failed — no quotes; keeping previous market.json')
    for (const e of errors) console.error(`- ${e}`)
    process.exitCode = 1
    return
  }

  const payload = {
    asOf: luxNowIso(),
    timezone: 'Europe/Luxembourg',
    source: 'yahoo-chart',
    instruments,
    fetchNotes: errors.length ? errors.map((e) => `Partial: ${e}`) : [],
  }

  const tmp = `${paths.market}.tmp`
  writeJson(tmp, payload)
  renameSync(tmp, paths.market)
  console.log(
    `Wrote ${instruments.length} instrument(s) to public/market.json (asOf ${payload.asOf})`,
  )
  if (errors.length) {
    console.warn('Partial fetch:')
    for (const e of errors) console.warn(`- ${e}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
