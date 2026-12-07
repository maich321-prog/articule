/// <reference types="vitest/config" />
import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Hébergée sur GitHub Pages : https://<compte>.github.io/articule/ (le dev reste sur « / »; le preview imite la production).
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/articule/' : '/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon-v2.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'], maximumFileSizeToCacheInBytes: 4_000_000 },
      manifest: {
        name: 'Articule',
        short_name: 'Articule',
        description: 'Ta mobilité du matin, un mouvement à la fois.',
        lang: 'fr',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        scope: '.',
        background_color: '#1C1F4A',
        theme_color: '#1C1F4A',
        icons: [
          { src: 'icon-192-v2.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  build: { rollupOptions: { input: { main: 'index.html' } } },
  test: { environment: 'jsdom' },
}))
