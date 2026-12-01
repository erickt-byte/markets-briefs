# Markets Briefs

Read-only viewer for daily markets and client briefings produced by the Markets Project.

## Purpose

- **List** dated briefs (newest first)
- **Detail** renders one brief’s markdown as HTML
- Source of truth stays in the Markets Project store; this app ships a packed copy under `public/briefs/`

## Cadence

- Weekday briefs at **08:00 Europe/Luxembourg**
- Intended published visibility: **team**
- Freshness intent: **automatic republish** after each morning brief (so the 8AM drop appears without a manual republish)

## Local

```bash
npm install
npm run dev
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

## Data

- Corpus: `public/briefs/daily-brief-YYYY-MM-DD.md`
- Index: `public/briefs/index.json`

## Publish

Confirm in the Cursor Publish dialog for this agent chat. Prefer **team** visibility.
