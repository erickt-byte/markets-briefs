import type { BriefIndex, BriefMeta } from './types'

export async function loadBriefIndex(): Promise<BriefMeta[]> {
  const res = await fetch('/briefs/index.json')
  if (!res.ok) {
    throw new Error(`Failed to load brief index (${res.status})`)
  }
  const data = (await res.json()) as BriefIndex
  return [...data.briefs].sort((a, b) => b.date.localeCompare(a.date))
}

export async function loadBriefMarkdown(file: string): Promise<string> {
  const res = await fetch(`/briefs/${file}`)
  if (!res.ok) {
    throw new Error(`Failed to load brief ${file} (${res.status})`)
  }
  return res.text()
}

export function formatBriefDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const d = new Date(Date.UTC(year, month - 1, day))
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
}
