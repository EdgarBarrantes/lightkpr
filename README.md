# LightKPR

Split a secret between people you trust. Write a password, a recovery phrase or a letter, or
pick a file; LightKPR turns it into shares (printable PDFs with QR codes, or text). One share on its own
reveals nothing; any chosen number of them together open it. Everything happens in the
browser: no accounts, no server, no requests to anywhere else.

Live at **https://lightkpr.com**. What it is good at and where it falls short:
[/how-it-works](https://lightkpr.com/how-it-works).

## How it works

The message is padded and encrypted with AES-256-GCM (Web Crypto). Only the 256-bit key is
split with Shamir's Secret Sharing ([`shamir-secret-sharing`](https://github.com/privy-io/shamir-secret-sharing),
audited by Cure53 and Zellic). Each share carries its piece of the key, the ciphertext and a
checksum; the header is authenticated, so typos, damaged shares, mixed sets and forged pieces
are caught. An optional passphrase (Argon2id, 64 MiB, 3 passes; PBKDF2 for passphrase shares made up to
2026-12-04) means the shares alone are not enough. There is no public-key cryptography, so
nothing for known quantum attacks to break. The format is specified in [docs/FORMAT.md](docs/FORMAT.md), so shares can be
opened without this site.

Files (up to 50 MB) are encrypted into a separate `.lkpr` file under a second key derived from
the same split key; the shares carry only the key piece and the locked file's SHA-256.

Every new set of shares is read back and opened before it is shown. The page is served with an
enforced Content-Security-Policy that forbids connections to any other server; fonts and the QR
decoder are self-hosted, and everything is loaded up front so it keeps working offline.

## The downloadable copy

`pnpm build` also makes `dist/lightkpr-offline.html`: the whole tool in one file, with its own
CSP in a `<meta>` tag (only its own inlined script runs; no connections at all). The site serves
it at `/lightkpr-offline.html` and shows its SHA-256 on /how-it-works. The build is
reproducible: from the same commit, `VITE_COMMIT=<12-character commit> pnpm build` gives the
same file, so you can check a copy against the source. (Checked between the Docker build,
node 24, and a local build; other Node or dependency versions may differ.)

## Development

```bash
pnpm install
pnpm dev
pnpm typecheck && pnpm lint && pnpm vitest run   # unit tests, including old-format shares
pnpm exec playwright test                         # browser tests: production build, offline, the single file
E2E_BASE_URL=http://127.0.0.1:8089 pnpm exec playwright test   # against the nginx image (real headers)
```

## Deployment

A static nginx image (`Dockerfile`, `deploy/nginx.conf`) on poseidon, deployed with
`scripts/deploy.sh` (builds locally, loads it over SSH, restarts the Coolify service). Neither
nginx nor Traefik (router label in `deploy/compose.yml`) logs visits; the privacy notice at
/terms relies on that.

## History

LightKPR began as a dead man's switch service (accounts, check-ins, automatic release by
email, payments). It never launched; this free tool is what remains. That code is kept at the
[`product-v1`](https://github.com/EdgarBarrantes/lightkpr/tree/product-v1) tag, and its
2026-09 security review is in `public/security-audit-2026-09.pdf`. Shares made with it still
open.

## License

MIT
