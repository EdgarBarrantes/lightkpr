# Security review 2026-09

- `report.html` is the source of the published report (`public/security-audit-2026-09.pdf`, page `/security`).
- `REVIEW_MANIFEST.json` is the machine-readable index: every finding with severity, CWE, code locations,
  the PR that fixed it and the command that fails if it regresses. Start there when re-reviewing.
- Regenerate the PDF after editing the HTML: `node scripts/render-audit-pdf.mjs` (uses Playwright's Chromium;
  set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a preinstalled browser).

Re-verify the whole review with the commands in `REVIEW_MANIFEST.json` -> `how_to_reverify`. Add a new dated folder
for each subsequent review and keep this one unchanged.
