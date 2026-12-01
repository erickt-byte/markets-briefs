import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

// GitHub Pages serves 404.html for unknown paths; copy index for SPA deep links.
const dist = resolve('dist')
copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'))
console.log('Wrote dist/404.html for GitHub Pages SPA fallback')
