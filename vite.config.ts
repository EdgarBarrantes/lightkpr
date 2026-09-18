import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import vercel from 'vite-plugin-vercel'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    nodePolyfills({
      // Whether to polyfill `node:` protocol imports
      protocolImports: true,
      // Whether to polyfill specific globals
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    }),
    vercel({
      prerender: {
        // Prerender these routes at build time for better SEO
        routes: [
          '/',
          '/welcome',
          '/how-it-works',
          '/pricing',
          '/privacy',
          '/terms',
          '/refund-policy',
          '/faq',
          '/404',
          '/signin',
          '/signup',
          '/restore',
          '/security'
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
  resolve: {
    alias: {
      // Polyfill Node.js modules for browser compatibility
      stream: 'stream-browserify',
      util: 'util',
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
