import { readdirSync, readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'travel-offline',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const files = [
          './', './index.html', './eiffel.svg', './manifest.webmanifest',
          ...Object.keys(bundle).filter(file => file.startsWith('assets/')).map(file => './' + file),
          ...['guide', 'images/places'].flatMap(dir =>
            readdirSync('public/' + dir).map(file => './' + dir + '/' + file)),
        ]
        const worker = readFileSync('src/offline-worker.js', 'utf8')
          .replace('__BUILD_ID__', randomUUID())
          .replace('/* ASSET_LIST */ []', JSON.stringify(files))
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker })
      },
    },
  ],
  server: {
    host: true,
    port: 5173,
  },
})
