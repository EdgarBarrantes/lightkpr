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

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  const offlineSha =
    !standalone && existsSync(OFFLINE) ? createHash('sha256').update(readFileSync(OFFLINE)).digest('hex') : '';
  return {
    plugins: [react(), ...(standalone ? [] : [offlineCopy()])],
    define: { __OFFLINE_SHA256__: JSON.stringify(offlineSha) },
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
      : { sourcemap: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 1600 },
  };
});
