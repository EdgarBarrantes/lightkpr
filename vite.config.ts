import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import vercel from 'vite-plugin-vercel'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    vercel({
      prerender: {
        // Prerender these routes at build time for better SEO
        routes: [
          '/',
          '/welcome',
          '/instructions',
          '/pricing',
          '/privacy',
          '/terms',
          '/refund-policy'
        ]
      }
    })
  ],
  base: '/',
  build: {
    ssrManifest: true,
    manifest: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
  server: {
    fs: {
      strict: true,
    },
  },
  // Add public assets to be optimized
  publicDir: 'public',
  assetsInclude: ['**/*.png', '**/*.jpg', '**/*.svg', '**/*.ico'],
})
