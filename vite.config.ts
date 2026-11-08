import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * `VITE_BASE_PATH` permite publicar bajo una subruta (por ejemplo GitHub Pages:
 * `/packerium/`). En Netlify o dominio propio se deja el valor por defecto `/`.
 */
const basePath = process.env.VITE_BASE_PATH ?? '/'

export default defineConfig({
  base: basePath,
  plugins: [
    vue(),
    VitePWA({
      // `prompt` evita que una actualización recargue la pestaña por su cuenta:
      // la app avisa y el usuario decide cuándo actualizar (no hay persistencia,
      // así que una recarga automática borraría el trabajo en curso).
      registerType: 'prompt',
      // Los íconos del manifest y el webmanifest los agrega el plugin; aquí
      // solo van los assets estáticos que no están declarados en el manifest.
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'Empaquetador de entregas',
        short_name: 'Empaquetador',
        description:
          'Prepara el paquete de documentos (factura, XML, remisiones y órdenes de compra) y envíalo desde el teléfono.',
        lang: 'es-MX',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f172a',
        theme_color: '#0f172a',
        categories: ['productivity', 'business'],
        prefer_related_applications: false,
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Incluye todos los JS del build, también los chunks dinámicos de
        // pdf-lib y fflate, para que convertir a PDF y generar el ZIP funcionen
        // sin conexión después de la primera visita.
        globPatterns: ['**/*.{js,css,html}'],
        cleanupOutdatedCaches: true,
        // Margen para que un chunk grande (pdf-lib) no quede fuera del precache.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // En modo `prompt` el service worker espera a que el usuario confirme.
        skipWaiting: false,
        clientsClaim: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
