import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'favicon.ico',
        'favicon.svg',
        'icon.svg',
        'apple-touch-icon-180x180.png',
      ],
      manifest: {
        name: 'PlanItDamnIt',
        short_name: 'PlanItDamnIt',
        description:
          'All your travel plans in one place. Plan trips, track tasks, save ideas, and relive memories.',
        theme_color: '#2F8F6E',
        background_color: '#FFF9F0',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // 'development' disables the SW's own terser pass, which otherwise
        // races with Rollup's terser worker pool on Vite 6 and fails the
        // build. The SW is ~5KB so the non-minified size is negligible.
        mode: 'development',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2,webp}'],
        // Mapbox GL is ~2.3 MB minified which blows the default 2 MiB precache
        // limit. Raise to 5 MiB so the main bundle can still be warm-cached
        // for offline shell. (The real fix is code-splitting MapPage behind a
        // dynamic import; parked on the roadmap.)
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/auth\/.*/, /^\/api\/.*/],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Mapbox vector tiles + sprites + styles. Cache aggressively — they
            // version themselves via query strings so a CacheFirst is safe.
            urlPattern: ({ url }) =>
              /api\.mapbox\.com|events\.mapbox\.com/.test(url.hostname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'mapbox-tiles',
              expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Legacy OSM / Carto tiles kept in the cache pattern in case any
            // archived view still references them. Safe no-op otherwise.
            urlPattern: ({ url }) =>
              /tile\.openstreetmap\.org|tile\.osm\.org|basemaps\.cartocdn\.com|api\.maptiler\.com/.test(
                url.hostname,
              ),
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Unsplash / external imagery
            urlPattern: ({ url }) =>
              /images\.unsplash\.com|plus\.unsplash\.com/.test(url.hostname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'images-external',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 14 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Supabase storage assets
            urlPattern: ({ url }) => /supabase\.co$/.test(url.hostname) && /\/storage\//.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'supabase-storage',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        // Keep the service worker OFF in dev so it can't interfere with HMR or
        // the existing web dev loop. It still ships in production builds.
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
