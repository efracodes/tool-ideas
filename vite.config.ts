import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/tool-ideas/',
  // PGlite loads its own wasm and data files by URL, which pre-bundling breaks.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Ideas',
        short_name: 'Ideas',
        description: 'Registro de ideas para tools personales',
        lang: 'es',
        display: 'standalone',
        background_color: '#eef2f0',
        theme_color: '#0b6b50',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The database engine has to be cached too, or the app cannot open offline.
        globPatterns: ['**/*.{js,css,html,svg,png,wasm,data}'],
        maximumFileSizeToCacheInBytes: 25 * 1024 * 1024,
      },
    }),
  ],
})
