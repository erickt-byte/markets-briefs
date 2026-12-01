import type { AgentArtifacts, RunLog } from './types'

function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`
  return `${base}${path.replace(/^\//, '')}`
}

async function loadJson<T>(path: string): Promise<T | null> {
  const res = await fetch(assetUrl(path))
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`)
  return (await res.json()) as T
}

export async function loadRunLog(): Promise<RunLog> {
  const data = await loadJson<RunLog>('data/run-log.json')
  return data ?? { lastRun: null, history: [] }
}

export async function loadAgentArtifacts(): Promise<AgentArtifacts> {
  const [catalysts, risks, themes, market] = await Promise.all([
    loadJson<AgentArtifacts['catalysts']>('catalysts.json'),
    loadJson<AgentArtifacts['risks']>('risks.json'),
    loadJson<AgentArtifacts['themes']>('themes.json'),
    loadJson<AgentArtifacts['market']>('market.json'),
  ])
  return { catalysts, risks, themes, market }
}

export function formatStamp(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Luxembourg',
  }).format(d)
}
