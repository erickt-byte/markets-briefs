# Markets Briefs

Read-only viewer for daily markets and client briefings produced by the Markets Project.

## Purpose

- **List** dated briefs (newest first)
- **Detail** renders one brief’s markdown as HTML
- Source of truth stays in the Markets Project store; this app ships a packed copy under `public/briefs/`

## Cadence

- Weekday briefs at **08:00 Europe/Luxembourg**
- Freshness intent: after each morning brief, sync packed corpus and redeploy Pages

## Hosting (GitHub Pages)

- Site path base: `/markets-briefs/`
- Deploy branch: `gh-pages` (built `dist/`)
- Workflow: `.github/workflows/deploy-pages.yml` on every push to `main`
- Expected URL once Pages is enabled: https://erickt-byte.github.io/markets-briefs/
- Repo is **public**, so the Pages site is **public**. Private GitHub Pages requires GitHub Pro (or equivalent) on a private repo — not configured here.

### One-time enable (repo admin)

GitHub → **erickt-byte/markets-briefs** → **Settings** → **Pages** → **Build and deployment** → Source **Deploy from a branch** → Branch **`gh-pages`** / **`/` (root)** → **Save**.

## Local

```bash
npm install
npm run dev
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
npm run deploy:pages   # optional manual push of dist to gh-pages
```

## Data

- Corpus: `public/briefs/daily-brief-YYYY-MM-DD.md`
- Index: `public/briefs/index.json`
