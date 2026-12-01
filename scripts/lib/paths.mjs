import { join } from 'node:path'

export const ROOT = process.cwd()

export const paths = {
  schedule: join(ROOT, 'agents', 'schedule.json'),
  sources: join(ROOT, 'sources.json'),
  market: join(ROOT, 'public', 'market.json'),
  catalysts: join(ROOT, 'public', 'catalysts.json'),
  risks: join(ROOT, 'public', 'risks.json'),
  themes: join(ROOT, 'public', 'themes.json'),
  briefsDir: join(ROOT, 'public', 'briefs'),
  evidenceDir: join(ROOT, 'evidence'),
  runLog: join(ROOT, 'data', 'run-log.json'),
  runLogPublic: join(ROOT, 'public', 'data', 'run-log.json'),
}

export function evidencePath(date) {
  return join(paths.evidenceDir, `${date}.json`)
}

export function briefPath(date) {
  return join(paths.briefsDir, `daily-brief-${date}.md`)
}
