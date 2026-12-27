import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeManifestIcons: false,
      devOptions: {
        // Disabled in HMR-less dev/preview iframe: vite-plugin-pwa's dev-sw.js requires
        // import.meta.hot.send('vite-pwa-plugin:dev-ready'), calls self.skipWaiting() + clientsClaim(),
        // and caches /index.html via NavigationRoute. Production builds emit full dist/sw.js.
        enabled: false,
      },
      includeAssets: [],
      manifest: {
        id: '/',
        name: 'SutraSparsh - Spiritual Wisdom Platform',
        short_name: 'SutraSparsh',
        description:
          'Calm, ad-free 5-minute spiritual micro-break sanctuary with Sanskrit shlokas, bilingual meanings, interactive word dictionary, and Indian voice recitation.',
        theme_color: '#ead9b8',
        background_color: '#fff8ea',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/?source=pwa',
        categories: ['books', 'education', 'lifestyle'],
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/apple-touch-icon.png',
            sizes: '180x180',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/favicon.png',
            sizes: '64x64',
            type: 'image/png',
            purpose: 'any',
          },
        ],
        shortcuts: [
          {
            name: 'Daily Sutra',
            short_name: 'Daily Sutra',
            description: 'Open today’s sacred Sanskrit shloka',
            url: '/?tab=today&source=pwa-shortcut',
            icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Audio Chant',
            short_name: 'Chant',
            description: 'Listen to today’s shloka recitation',
            url: '/?tab=today&listen=1&source=pwa-shortcut',
            icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Bookmarks',
            short_name: 'Saved',
            description: 'Review saved shlokas and journal reflections',
            url: '/?tab=my-journey&source=pwa-shortcut',
            icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff,woff2,webmanifest}'],
        globIgnores: ['**/assets/aistudio/**', 'manifest.webmanifest', 'festival-config.json', 'festivals-*.json', 'sandhya-aarti-catalog.json'],
        importScripts: ['/sw-notifications.js', '/sw-pwa-media.js'],
        cleanupOutdatedCaches: true,
        skipWaiting: false,
        clientsClaim: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/festival-config\.json$/, /^\/festivals-\d{4}\.json$/, /^\/sandhya-aarti-catalog\.json$/],
        runtimeCaching: [
          {
            // App Navigation: Network-First with cached index.html SPA fallback
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'sutrasparsh-pages-v1',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Verse/Sutra & Daily Wisdom APIs (Stale-While-Revalidate)
            urlPattern: /\/api\/(content|verses|v1\/wisdom)\b.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'sutrasparsh-scripture-api-v1',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Festival Overlay runtime config & annual Panchang JSON (Network-First so published edits appear immediately)
            urlPattern: /\/(festival-config|festivals-\d{4})\.json$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'sutrasparsh-festivals-v1',
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            // Sandhya Aarti catalog JSON (Network-First so CMS updates appear promptly with offline fallback)
            urlPattern: /\/sandhya-aarti-catalog\.json$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'sutrasparsh-aarti-v1',
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 5,
                maxAgeSeconds: 60 * 60 * 24,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            // Immutable Hashed Static Assets (JS/CSS)
            urlPattern: /\/assets\/.*\.(js|css)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'sutrasparsh-static-assets-v1',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Google Fonts Stylesheets
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
          {
            // Google Fonts Webfonts & local woff2 fonts
            urlPattern: ({ url }) =>
              url.origin === 'https://fonts.gstatic.com' || /\.(woff2?|ttf|otf)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Images & Artwork (Stale-While-Revalidate with LRU eviction)
            urlPattern: /\.(png|webp|jpg|jpeg|svg)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'sutrasparsh-images-v1',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 30,
                purgeOnQuotaError: true,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    ws: false,
  },
});
