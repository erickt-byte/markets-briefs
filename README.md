# Markets Briefs

Read-only viewer for daily markets and client briefings produced by the Markets Project. Conversation prep for financial advisors — never personalized recommendations.

## Purpose

- **List** dated briefs (newest first)
- **Detail** renders one brief’s markdown as HTML
- **Status** (`/status`) shows last orchestrator run + artifact timestamps
- Source of truth for morning research stays in the Markets Project; this repo holds packed briefs, evidence, and agent outputs under `public/`

## Agent layout

| Path | Role |
| --- | --- |
| `agents/orchestrator.md` | Morning run order; **only** place that commits/pushes |
| `agents/schedule.json` | Cadence (who runs which weekday) |
| `agents/brief.md` | Daily brief writer |
| `agents/catalysts.md` | Calendar catalysts → `public/catalysts.json` |
| `agents/risks.md` | Qualitative risks → `public/risks.json` |
| `agents/themes.md` | Multi-day themes → `public/themes.json` |
| `evidence/YYYY-MM-DD.json` | Grounding pack for the day |
| `public/market.json` | Free public quotes (`fetch:markets`; Yahoo chart + ECB/Frankfurter FX fallback) |
| `sources.json` | Curated public sources (`fetch:sources`) |
| `data/run-log.json` | Orchestrator run log (mirrored to `public/data/`) |

Separate Cursor specialists are not required for the scripts to run: `npm run orchestrate` follows the same order, skipping undued agents per `schedule.json`. Content for `brief` is written by Cursor/human per `agents/brief.md`; catalysts/risks/themes can be rebuilt from evidence with `--write-agents` (no invented figures).

## Cadence (Europe/Luxembourg)

- **brief / catalysts / risks:** weekdays (Mon–Fri)
- **themes:** Monday and Thursday only
- Skipped agents keep prior output; UI shows last-updated timestamps on `/status`
- Weekday **08:00** Luxembourg morning run (Project timer) follows `agents/orchestrator.md`

## Orchestrator order

`fetch:markets` → `fetch:sources` → due agents (`brief` → `catalysts` → `risks` → `themes`) → `check:consistency` → `check:brief` → `check:data` → `sync:briefs` → **one** commit + push to `main`.

On agent failure: continue others, keep previous file version, record failure in the run log.

## How to run one agent manually

```bash
npm run agent:brief        # validate today's brief (does not auto-write)
npm run agent:catalysts    # validate public/catalysts.json
npm run agent:risks
npm run agent:themes

# Rebuild JSON agents from evidence only (never invents):
npm run agent:catalysts -- --write
npm run agent:risks -- --write
npm run agent:themes -- --write
```

Full scripted pipeline (no commit):

```bash
npm run orchestrate
npm run orchestrate -- --write-agents
```

Single commit+push at the end (orchestrator only):

```bash
npm run orchestrate -- --write-agents --commit
```

Checks:

```bash
npm run check:consistency
npm run check:brief
npm run check:data
```

## Hosting (GitHub Pages)

- Live URL: https://erickt-byte.github.io/markets-briefs/
- Status: https://erickt-byte.github.io/markets-briefs/status
- Site path base: `/markets-briefs/`
- Deploy branch: `gh-pages` (built `dist/`)
- Workflow: `.github/workflows/deploy-pages.yml` on every push to `main`
- Repo is **public**, so the Pages site is **public**

## Local

```bash
npm install
npm run dev
npm run sync:briefs
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

## Data

- Briefs: `public/briefs/daily-brief-YYYY-MM-DD.md`
- Index: `public/briefs/index.json` (from `npm run sync:briefs`)
- No backend, no paid APIs, no API keys in the browser
