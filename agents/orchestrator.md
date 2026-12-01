# Morning orchestrator

Single weekday morning run for Markets Briefs. **Agents never commit or push alone.** Only this orchestrator (or the human following it) performs **one** commit and push at the end.

Timezone for “today” and cadence: **Europe/Luxembourg**.

## Order (strict)

1. `fetch:markets` — `npm run fetch:markets` → updates `public/market.json`
2. `fetch:sources` — `npm run fetch:sources` → refreshes/validates `sources.json`
3. Read `agents/schedule.json`. Skip undued specialists (e.g. themes except Mon/Thu). UI keeps prior file timestamps when skipped.
4. Due agents **in this order** (follow each `agents/<name>.md`):
   1. `brief`
   2. `catalysts`
   3. `risks`
   4. `themes` (if due)
5. Consistency check — `npm run check:consistency`
6. `check:brief` — `npm run check:brief`
7. `check:data` — `npm run check:data`
8. `sync:briefs` — `npm run sync:briefs`
9. Update `data/run-log.json` (and mirror under `public/data/run-log.json`)
10. **One** commit covering all changed artifacts + **one** push to `main` (Pages redeploy via Actions)

Convenience: `npm run orchestrate` runs the scripted steps (fetch → due agent runners → checks → sync → run-log). Content writers still must obey the agent markdown specs. Add `--commit` only when ready for the single push.

## On agent failure

- Continue remaining agents and checks.
- Keep the **previous version** of that agent’s output file (do not delete/blank it).
- Record the failure and what could not be verified in `data/run-log.json`.
- Do not silently present stale content as a fresh successful write — the run log must show `failed` / `skipped` for that step.

## Manual single-agent run

```bash
npm run agent:brief
npm run agent:catalysts
npm run agent:risks
npm run agent:themes
```

Each command prints the spec path, allowed inputs, output path, and validates the output schema if the file exists. Use after editing by hand or after a Cursor specialist write. Still **no** per-agent commit — return to the orchestrator for the single push.

## Audience / compliance reminder

Financial advisors; conversation prep only. No personalized recommendations. No API keys in the browser. No paid services required for fetch scripts (`fetch:markets` uses public Yahoo chart + ECB/Frankfurter FX fallback).
