import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Where the built site is mounted.
 * Unset or `/` serves from the domain root (the store zip, a local preview).
 * GitHub Pages for this repo sets VITE_BASE=/Driftline/.
 * Accepts `Driftline`, `/Driftline`, or `/Driftline/` and always ends with a slash.
 */
function siteBase(): string {
  const raw = (process.env.VITE_BASE ?? '/').trim()
  if (raw === '' || raw === '/') return '/'
  const trimmed = raw.replace(/^\/+|\/+$/g, '')
  return `/${trimmed}/`
}

const base = siteBase()

export default defineConfig({
  base,
  server: {
    host: true,
    port: 4317,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 4329,
    strictPort: true,
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'Driftline',
        short_name: 'Driftline',
        description:
          'An idle mining claim in the asteroid belt. Tap ore, launch drones, and refine credits while you are away.',
        theme_color: '#070b14',
        background_color: '#070b14',
        display: 'standalone',
        orientation: 'any',
        start_url: base,
        scope: base,
        lang: 'en',
        categories: ['games'],
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff,woff2}'],
        navigateFallback: 'index.html',
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
