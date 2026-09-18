// Renders docs/security-review/<date>/report.html to public/security-audit-<date>.pdf with Chromium.
// Usage: node scripts/render-audit-pdf.mjs [2026-09]
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const date = process.argv[2] ?? '2026-09';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'docs', 'security-review', date, 'report.html');
const target = path.join(root, 'public', `security-audit-${date}.pdf`);
if (!fs.existsSync(source)) {
  console.error(`Report source not found: ${source}`);
  process.exit(1);
}

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
});
const page = await browser.newPage();
await page.goto(pathToFileURL(source).href, { waitUntil: 'load' });
await page.pdf({
  path: target,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: '<div></div>',
  footerTemplate:
    '<div style="width:100%;font-size:8px;color:#5b6470;padding:0 18mm;display:flex;justify-content:space-between;">' +
    '<span>LightKPR Security Review 2026-09 &middot; Claude Fable 5.1 (Anthropic)</span>' +
    '<span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
  margin: { top: '22mm', bottom: '22mm', left: '18mm', right: '18mm' },
});
await browser.close();
console.log(`Wrote ${path.relative(root, target)} (${(fs.statSync(target).size / 1024).toFixed(0)} KB)`);
