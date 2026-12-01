import { mirrorRunLog, readJson, writeJson } from './io.mjs'
import { paths } from './paths.mjs'

export function loadRunLog() {
  return (
    readJson(paths.runLog) ?? {
      lastRun: null,
      history: [],
    }
  )
}

export function saveRunLog(log) {
  writeJson(paths.runLog, log)
  mirrorRunLog(paths.runLog, paths.runLogPublic)
}

export function startRunRecord({ date, dueAgents, skippedAgents }) {
  return {
    startedAt: new Date().toISOString(),
    finishedAt: null,
    timezone: 'Europe/Luxembourg',
    date,
    status: 'running',
    dueAgents,
    skippedAgents,
    steps: [],
    failures: [],
    commitSha: null,
  }
}

export function addStep(run, step) {
  run.steps.push(step)
  if (step.status === 'failed') {
    run.failures.push({
      id: step.id,
      detail: step.detail ?? 'failed',
    })
  }
}

export function finishRun(run) {
  run.finishedAt = new Date().toISOString()
  if (run.failures.length === 0) run.status = 'success'
  else if (run.steps.some((s) => s.status === 'ok')) run.status = 'partial'
  else run.status = 'failed'

  const log = loadRunLog()
  if (log.lastRun) {
    log.history = [log.lastRun, ...(log.history ?? [])].slice(0, 30)
  }
  log.lastRun = run
  saveRunLog(log)
  return log
}
