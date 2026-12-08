import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const OFFLINE = 'dist-standalone/lightkpr-offline.html';

/** Ships the downloadable copy (built first by `vite build --mode standalone`) with the site. */
function offlineCopy(): Plugin {
  return {
    name: 'lightkpr-offline-copy',
    apply: 'build',
    generateBundle() {
      if (!existsSync(OFFLINE)) return;
      const html = readFileSync(OFFLINE);
      this.emitFile({ type: 'asset', fileName: 'lightkpr-offline.html', source: html });
      const sha = createHash('sha256').update(html).digest('hex');
      this.emitFile({ type: 'asset', fileName: 'lightkpr-offline.html.sha256', source: `${sha}  lightkpr-offline.html\n` });
    },
  };
}

/** breakglass.<host> serves the Break Glass page (nginx does the same in production, deploy/nginx.conf). */
function breakglassHost(): Plugin {
  const rewrite = (req: { headers: { host?: string }; url?: string }, _res: unknown, next: () => void) => {
    const path = (req.url ?? '/').split('?')[0];
    if (req.headers.host?.startsWith('breakglass.') && !/\.[a-z0-9]+$/i.test(path) && !path.startsWith('/@') && !path.startsWith('/src/') && !path.startsWith('/node_modules/')) {
      req.url = '/breakglass.html';
    }
    next();
  };
  return {
    name: 'lightkpr-breakglass-host',
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  };
}

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  const offline = !standalone && existsSync(OFFLINE) ? readFileSync(OFFLINE) : null;
  const offlineSha = offline ? createHash('sha256').update(offline).digest('hex') : '';
  return {
    plugins: [react(), ...(standalone ? [] : [offlineCopy(), breakglassHost()])],
    define: { __OFFLINE_SHA256__: JSON.stringify(offlineSha), __OFFLINE_BYTES__: JSON.stringify(offline?.length ?? 0) },
    build: standalone
      ? {
          // One file: every script, style, font and the QR decoder inlined (scripts/inline-standalone.mjs).
          outDir: 'dist-standalone',
          emptyOutDir: true,
          sourcemap: false,
          assetsInlineLimit: () => true,
          cssCodeSplit: false,
          modulePreload: false,
          chunkSizeWarningLimit: 6000,
          copyPublicDir: false,
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : {
          sourcemap: false,
          assetsInlineLimit: 0,
          chunkSizeWarningLimit: 1600,
          rollupOptions: { input: { main: 'index.html', breakglass: 'breakglass.html' } },
        },
  };
});
