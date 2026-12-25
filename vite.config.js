import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Writes sw.js with the exact list of built files, so the app opens offline after one visit. */
const offline = () => ({
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = ['./', ...Object.keys(bundle).filter((f) => !f.endsWith('.html') && !f.endsWith('.woff')), ...readdirSync('public')]
    const hash = createHash('sha256').update(files.join())
    for (const f of readdirSync('public')) hash.update(readFileSync(`public/${f}`))
    hash.update(readFileSync('index.html'))
    this.emitFile({
      type: 'asset',
      fileName: 'sw.js',
      source: readFileSync('sw.template.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files)),
    })
  },
})

// base './' lets the same build work at a domain root or in a GitHub Pages subfolder.
export default defineConfig({ base: './', plugins: [react(), offline()] })
