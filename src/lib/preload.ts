/**
 * Loads the parts that are otherwise fetched on first use (PDF maker, QR scanner and its decoder,
 * the reader for older shares), so that once the page has loaded it keeps working with the
 * network turned off. Nothing is stored on the device: they only stay in this tab's memory.
 */
export function preloadForOffline() {
  const run = () => {
    void import('./pdf').catch(() => {});
    void import('../components/Scanner').catch(() => {});
    void import('./zxing').then((m) => m.warmUp()).catch(() => {});
    void import('mlkem').catch(() => {});
    // Fonts load when text first uses them; the share codes' font only appears with the shares.
    for (const face of ['400 1em "IBM Plex Mono"', '600 1em "Bricolage Grotesque"', '800 1em "Bricolage Grotesque"', '700 1em "Atkinson Hyperlegible"']) {
      void document.fonts?.load(face).catch(() => {});
    }
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1500);
}
