# Agent: risks

## Purpose

List conversation-relevant risk themes (macro, geo, market structure) grounded in today’s evidence. Qualitative severity only.

## Allowed inputs

- `evidence/YYYY-MM-DD.json`
- `public/market.json`
- `sources.json`
- Today’s brief `public/briefs/daily-brief-YYYY-MM-DD.md` (when present)

## Single output file

`public/risks.json`

## Schema

```json
{
  "date": "YYYY-MM-DD",
  "updatedAt": "ISO-8601 with offset",
  "timezone": "Europe/Luxembourg",
  "items": [
    {
      "id": "risk-…",
      "title": "string",
      "severity": "high|medium|low",
      "summary": "string",
      "evidenceIds": ["ev-…"],
      "mentionedInBrief": true
    }
  ],
  "unverifiedNotes": ["string"]
}
```

`severity` is categorical only — never a 1–10 or percent “risk score.”

## Hard rules

- Only supplied evidence / market / sources / today’s brief.
- Never invent figures, dates, or URLs.
- Unconfirmed → omit or `unverifiedNotes`.
- No personalized recommendations.
- No numeric risk scores.
- High-severity items should be reflected in today’s brief when the brief agent ran; consistency check enforces this.

## Failure behavior

On failure: keep previous `public/risks.json`, record failure in the run log, continue other agents.
