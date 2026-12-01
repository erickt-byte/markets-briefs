import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const briefsDir = join('public', 'briefs')
const indexPath = join(briefsDir, 'index.json')
const fileRe = /^daily-brief-(\d{4}-\d{2}-\d{2})\.md$/

function firstHeading(md) {
  const match = md.match(/^#\s+(.+)$/m)
  return match ? match[1].trim() : null
}

function teaserFrom(md) {
  const snapshot = md.split(/^## Snapshot\s*$/m)[1]
  const body = snapshot ?? md
  const para = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').replace(/[*_`#]/g, '').trim())
    .find((p) => p.length > 40 && !p.startsWith('|') && !p.startsWith('- '))
  if (!para) return 'Daily markets and client briefing.'
  return para.length > 180 ? `${para.slice(0, 177).trimEnd()}…` : para
}

const briefs = readdirSync(briefsDir)
  .map((file) => {
    const match = file.match(fileRe)
    if (!match) return null
    const date = match[1]
    const md = readFileSync(join(briefsDir, file), 'utf8')
    return {
      date,
      title: firstHeading(md) ?? `Daily markets briefing — ${date}`,
      teaser: teaserFrom(md),
      file,
    }
  })
  .filter(Boolean)
  .sort((a, b) => b.date.localeCompare(a.date))

writeFileSync(indexPath, `${JSON.stringify({ briefs }, null, 2)}\n`)
console.log(`Wrote ${briefs.length} brief(s) to ${indexPath}`)
for (const brief of briefs) {
  console.log(`- ${brief.date}: ${brief.file}`)
}
