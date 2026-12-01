#!/usr/bin/env node
/**
 * Morning orchestrator (scripted steps).
 * Order matches agents/orchestrator.md.
 *
 * Usage:
 *   npm run orchestrate
 *   npm run orchestrate -- --write-agents
 *   npm run orchestrate -- --commit
 */
import { spawnSync } from 'node:child_process'
import { luxDate } from './lib/lux-date.mjs'
import { dueAgents } from './lib/schedule.mjs'
import {
  addStep,
  finishRun,
  startRunRecord,
} from './lib/run-log.mjs'

function runNpm(script, extraArgs = []) {
  const result = spawnSync('npm', ['run', script, ...extraArgs], {
    encoding: 'utf8',
    stdio: 'pipe',
  })
  const stdout = result.stdout || ''
  const stderr = result.stderr || ''
  if (stdout.trim()) process.stdout.write(stdout)
  if (stderr.trim()) process.stderr.write(stderr)
  return {
    ok: result.status === 0,
    status: result.status ?? 1,
    detail: (stderr || stdout).trim().split('\n').slice(-3).join(' | '),
  }
}

function runNode(scriptPath, args = []) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    encoding: 'utf8',
    stdio: 'pipe',
  })
  const stdout = result.stdout || ''
  const stderr = result.stderr || ''
  if (stdout.trim()) process.stdout.write(stdout)
  if (stderr.trim()) process.stderr.write(stderr)
  return {
    ok: result.status === 0,
    status: result.status ?? 1,
    detail: (stderr || stdout).trim().split('\n').slice(-3).join(' | '),
  }
}

function gitCommitPush(message) {
  const add = spawnSync('git', ['add', '-A'], { encoding: 'utf8' })
  if (add.status !== 0) return { ok: false, detail: add.stderr }
  const status = spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' })
  if (!status.stdout.trim()) {
    return { ok: true, detail: 'nothing to commit', sha: null }
  }
  const commit = spawnSync('git', ['commit', '-m', message], { encoding: 'utf8' })
  if (commit.status !== 0) return { ok: false, detail: commit.stderr || commit.stdout }
  const sha = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' })
  const push = spawnSync('git', ['push', 'origin', 'HEAD'], { encoding: 'utf8' })
  if (push.status !== 0) return { ok: false, detail: push.stderr || push.stdout }
  return { ok: true, detail: 'pushed', sha: (sha.stdout || '').trim() }
}

function main() {
  const args = process.argv.slice(2)
  const writeAgents = args.includes('--write-agents')
  const doCommit = args.includes('--commit')
  const date = process.env.BRIEF_DATE || luxDate()
  const { due, skipped, weekday } = dueAgents()

  console.log(`Orchestrator date=${date} weekday=${weekday}`)
  console.log(`Due: ${due.join(', ') || '(none)'}`)
  console.log(`Skipped: ${skipped.join(', ') || '(none)'}`)

  const run = startRunRecord({
    date,
    dueAgents: due,
    skippedAgents: skipped,
  })

  // 1. fetch:markets
  {
    const r = runNpm('fetch:markets')
    addStep(run, {
      id: 'fetch:markets',
      status: r.ok ? 'ok' : 'failed',
      detail: r.detail || (r.ok ? 'updated market.json' : 'fetch failed'),
    })
  }

  // 2. fetch:sources
  {
    const r = runNpm('fetch:sources')
    addStep(run, {
      id: 'fetch:sources',
      status: r.ok ? 'ok' : 'failed',
      detail: r.detail || (r.ok ? 'updated sources.json' : 'fetch failed'),
    })
  }

  // 3–4. due agents in order
  for (const id of ['brief', 'catalysts', 'risks', 'themes']) {
    if (skipped.includes(id)) {
      addStep(run, {
        id: `agent:${id}`,
        status: 'skipped',
        detail: `Not due on ${weekday}; previous output retained`,
      })
      continue
    }
    const agentArgs = writeAgents && id !== 'brief' ? [id, '--write'] : [id]
    const r = runNode('scripts/run-agent.mjs', agentArgs)
    addStep(run, {
      id: `agent:${id}`,
      status: r.ok ? 'ok' : 'failed',
      detail:
        r.detail ||
        (r.ok
          ? 'validated'
          : 'agent failed — previous file retained if present'),
    })
  }

  // 5. consistency
  {
    const r = runNpm('check:consistency')
    addStep(run, {
      id: 'check:consistency',
      status: r.ok ? 'ok' : 'failed',
      detail: r.detail || (r.ok ? 'passed' : 'consistency failed'),
    })
  }

  // 6. check:brief
  {
    const r = runNpm('check:brief')
    addStep(run, {
      id: 'check:brief',
      status: r.ok ? 'ok' : 'failed',
      detail: r.detail || (r.ok ? 'passed' : 'brief check failed'),
    })
  }

  // 7. check:data
  {
    const r = runNpm('check:data')
    addStep(run, {
      id: 'check:data',
      status: r.ok ? 'ok' : 'failed',
      detail: r.detail || (r.ok ? 'passed' : 'data check failed'),
    })
  }

  // 8. sync:briefs
  {
    const r = runNpm('sync:briefs')
    addStep(run, {
      id: 'sync:briefs',
      status: r.ok ? 'ok' : 'failed',
      detail: r.detail || (r.ok ? 'index rebuilt' : 'sync failed'),
    })
  }

  // 9. run log finished below via finishRun

  // 10. optional single commit+push
  if (doCommit) {
    const r = gitCommitPush(`chore: morning orchestrator run ${date}`)
    addStep(run, {
      id: 'commit+push',
      status: r.ok ? 'ok' : 'failed',
      detail: r.detail,
    })
    if (r.sha) run.commitSha = r.sha
  } else {
    addStep(run, {
      id: 'commit+push',
      status: 'skipped',
      detail: 'Pass --commit for the single orchestrator commit/push',
    })
  }

  const log = finishRun(run)
  console.log(`Run status: ${log.lastRun.status}`)
  console.log(`Run log: data/run-log.json (mirrored to public/data/run-log.json)`)
  if (log.lastRun.failures.length) {
    console.error('Failures:')
    for (const f of log.lastRun.failures) console.error(`- ${f.id}: ${f.detail}`)
    process.exitCode = 1
  }
}

main()
