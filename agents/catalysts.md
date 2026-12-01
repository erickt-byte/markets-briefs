# Agent: catalysts

## Purpose

Extract today’s and near-term economic/calendar catalysts for advisor conversation prep. Fact sheet only — not a forecast.

## Allowed inputs

- `evidence/YYYY-MM-DD.json`
- `public/market.json`
- `sources.json`
- Today’s brief `public/briefs/daily-brief-YYYY-MM-DD.md` (when present)

## Single output file

`public/catalysts.json`

## Schema

```json
{
  "date": "YYYY-MM-DD",
  "updatedAt": "ISO-8601 with offset",
  "timezone": "Europe/Luxembourg",
  "items": [
    {
      "id": "cat-…",
      "title": "string",
      "when": "string (CET/CEST clock or day label from evidence)",
      "status": "scheduled|confirmed|out",
      "whyItMatters": "string",
      "evidenceIds": ["ev-…"],
      "figures": ["only strings copied from evidence/market"]
    }
  ],
  "unverifiedNotes": ["string"]
}
```

## Hard rules

- Only supplied evidence / market / sources / today’s brief.
- Never invent figures, dates, or URLs.
- Unconfirmed → omit or list under `unverifiedNotes`.
- No personalized recommendations.
- No numeric risk scores.

## Failure behavior

On failure: keep the previous `public/catalysts.json` version, append a failure note to the run log, and continue the orchestrator. Do not blank the file.
