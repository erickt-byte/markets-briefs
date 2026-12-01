import { readJson } from './io.mjs'
import { luxWeekday } from './lux-date.mjs'
import { paths } from './paths.mjs'

const AGENT_ORDER = ['brief', 'catalysts', 'risks', 'themes']

export function loadSchedule() {
  return readJson(paths.schedule)
}

export function dueAgents(now = new Date()) {
  const schedule = loadSchedule()
  const weekday = luxWeekday(now)
  const due = []
  const skipped = []

  for (const id of AGENT_ORDER) {
    const cfg = schedule.agents[id]
    if (!cfg) continue
    if (cfg.days.includes(weekday)) due.push(id)
    else skipped.push(id)
  }

  return { weekday, due, skipped, schedule }
}

export { AGENT_ORDER }
