# Agent: themes

## Purpose

Maintain a short set of multi-day narrative themes advisors may hear in client conversations. Updated Mondays and Thursdays only.

## Allowed inputs

- `evidence/YYYY-MM-DD.json`
- `public/market.json`
- `sources.json`
- Today’s brief `public/briefs/daily-brief-YYYY-MM-DD.md` (when present)
- Previous `public/themes.json` (may refresh wording only when still supported by evidence)

## Single output file

`public/themes.json`

## Schema

```json
{
  "date": "YYYY-MM-DD",
  "updatedAt": "ISO-8601 with offset",
  "timezone": "Europe/Luxembourg",
  "items": [
    {
      "id": "theme-…",
      "title": "string",
      "summary": "string",
      "evidenceIds": ["ev-…"],
      "sourceIds": ["src-…"],
      "figures": ["only strings present in evidence or market.json"]
    }
  ],
  "unverifiedNotes": ["string"]
}
```

## Hard rules

- Only supplied evidence / market / sources / today’s brief.
- Every cited `sourceIds` entry must exist in `sources.json`.
- Every cited figure must appear in evidence or `market.json`.
- Never invent figures, dates, or URLs.
- Unconfirmed → omit or `unverifiedNotes`.
- No personalized recommendations.
- No numeric risk scores.

## Failure behavior

On failure: keep previous `public/themes.json` (UI keeps last updated timestamp), record failure in the run log, continue.
