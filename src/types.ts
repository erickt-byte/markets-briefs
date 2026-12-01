export type BriefMeta = {
  date: string
  title: string
  teaser: string
  file: string
}

export type BriefIndex = {
  briefs: BriefMeta[]
}

export type RunStep = {
  id: string
  status: 'ok' | 'failed' | 'skipped' | 'running'
  detail?: string
}

export type RunRecord = {
  startedAt: string
  finishedAt: string | null
  timezone: string
  date: string
  status: 'success' | 'partial' | 'failed' | 'running'
  dueAgents: string[]
  skippedAgents: string[]
  steps: RunStep[]
  failures: { id: string; detail: string }[]
  commitSha: string | null
}

export type RunLog = {
  lastRun: RunRecord | null
  history: RunRecord[]
}

export type DatedArtifact = {
  date: string
  updatedAt: string
  items?: unknown[]
}

export type AgentArtifacts = {
  catalysts: DatedArtifact | null
  risks: DatedArtifact | null
  themes: DatedArtifact | null
  market: { asOf?: string } | null
}
