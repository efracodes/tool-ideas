import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { TOOL } from './src/tool.ts'

export default defineConfig({
  base: TOOL.base,
  // PGlite loads its own wasm and data files by URL, which pre-bundling breaks.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  plugins: [
    react(),
    {
      name: 'tool-html',
      transformIndexHtml: (html) => html.replace('{{name}}', TOOL.name).replace('{{description}}', TOOL.description),
    },
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: TOOL.name,
        short_name: TOOL.name,
        description: TOOL.description,
        lang: 'es',
        display: 'standalone',
        background_color: '#1c1411',
        theme_color: '#1c1411',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The database engine and the fonts have to be cached too, or the app cannot open offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm,data}'],
        maximumFileSizeToCacheInBytes: 25 * 1024 * 1024,
      },
    }),
  ],
})
