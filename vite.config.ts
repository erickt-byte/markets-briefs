import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Project Pages URL: https://erickt-byte.github.io/markets-briefs/
export default defineConfig({
  base: '/markets-briefs/',
  plugins: [react()],
})
