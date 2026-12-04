// Turns the standalone build (dist-standalone/) into one self-contained HTML file with its own
// Content-Security-Policy: it may run only its own inline code and may contact no server at all.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const dir = 'dist-standalone';
let html = readFileSync(`${dir}/index.html`, 'utf8');
const assets = readdirSync(`${dir}/assets`);
const read = (name) => readFileSync(`${dir}/assets/${name}`, 'utf8');

// Links to the site's icons and manifest do not exist next to a downloaded file.
html = html.replace(/\s*<link rel="(icon|apple-touch-icon|manifest)"[^>]*>/g, '');
html = html.replace(/\s*<meta property="og:[^>]*>|\s*<meta name="twitter:[^>]*>/g, '');

const js = assets.filter((a) => a.endsWith('.js'));
const css = assets.filter((a) => a.endsWith('.css'));
if (js.length !== 1 || css.length > 1) throw new Error(`expected one script and at most one stylesheet, got ${assets.join(', ')}`);

let code = read(js[0]).replace(/<\/script/gi, '<\\/script');
const scriptTag = new RegExp(`<script type="module"[^>]*src="[^"]*${js[0].replace('.', '\\.')}"[^>]*></script>`);
if (!scriptTag.test(html)) throw new Error('script tag not found');
html = html.replace(scriptTag, () => '');
if (css.length) {
  const styleTag = new RegExp(`<link rel="stylesheet"[^>]*href="[^"]*${css[0].replace('.', '\\.')}"[^>]*>`);
  if (!styleTag.test(html)) throw new Error('stylesheet tag not found');
  html = html.replace(styleTag, () => `<style>${read(css[0])}</style>`);
}
// The script goes at the end of <body>, after #root exists.
html = html.replace('</body>', () => `<script type="module">${code}</script>\n  </body>`);

if (/(src|href)="\/(?!\/)/.test(html.replace(/<script type="module">[\s\S]*<\/script>/, ''))) {
  throw new Error('a reference to a separate file is left in the HTML');
}

const hash = createHash('sha256').update(code).digest('base64');
const csp = [
  "default-src 'none'",
  `script-src 'sha256-${hash}' 'wasm-unsafe-eval'`,
  "style-src 'unsafe-inline'",
  'img-src data: blob:',
  'font-src data:',
  'connect-src data:', // the QR decoder is fetched from an inlined data: address, nothing else
  'media-src blob: mediastream:',
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');
html = html.replace('<meta charset="UTF-8" />', () => `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta name="referrer" content="no-referrer" />`);

writeFileSync(`${dir}/lightkpr-offline.html`, html);
const size = (Buffer.byteLength(html) / 1024 / 1024).toFixed(1);
console.log(`${dir}/lightkpr-offline.html: ${size} MB, sha256 ${createHash('sha256').update(html).digest('hex')}`);
