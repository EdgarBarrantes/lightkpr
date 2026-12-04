# LightKPR share format, version 3

This document is enough to open LightKPR shares without lightkpr.com. The reference
implementation is `src/crypto/shares.ts`.

## Share text

```
LKPR3-<base64url, no padding>
```

Whitespace inside a share (line breaks from printing) is ignored. A QR code holds a link,
`https://lightkpr.com/restore#LKPR3-…`; the share is everything after `#`.

## Bytes

| Field | Size | Notes |
|---|---|---|
| version | 1 | `3` |
| flags | 1 | bit 0: a passphrase is needed; bit 1: file mode (see below); bit 2: the passphrase is stretched with Argon2id (only with bit 0). Other bits must be 0 |
| threshold | 1 | shares needed, 2..total |
| total | 1 | shares made, 2..20 |
| setId | 8 | random; equal on every share of one secret |
| salt | 16 | only when the passphrase flag is set |
| number | 1 | 1..total, as printed on the share |
| iv | 12 | AES-GCM nonce; equal on every share of one secret |
| keyShare | 33 | Shamir share of the 32-byte key K (32 bytes + x coordinate last) |
| ciphertext | ≥ 80 | AES-256-GCM output including the 16-byte tag; equal on every share |
| checksum | 4 | first 4 bytes of SHA-256 over every preceding byte |

`header` = version through salt (everything before `number`).

## Opening

1. Check each share's checksum. Keep shares with equal `setId`, `header`, `iv` and
   `ciphertext`; drop duplicates by `number`.
2. Combine `threshold` or more `keyShare`s into K with Shamir's Secret Sharing over GF(2^8)
   (polynomial x⁸ + x⁴ + x³ + x + 1, as in `shamir-secret-sharing` by Privy and HashiCorp Vault).
3. Input key material: `K`, or with a passphrase `K || S`, where S is 32 bytes:
   - flag bit 2 set (passphrase shares made since 2026-12-04): `Argon2id(password = NFC(passphrase), salt,
     memory = 65536 KiB, passes = 3, parallelism = 1, length = 32)` (RFC 9106, version 0x13);
   - flag bit 2 clear (earlier passphrase shares):
     `PBKDF2-HMAC-SHA256(NFC(passphrase), salt, 600000 iterations, 32 bytes)`.
4. Message key: `HKDF-SHA256(ikm, salt = setId, info = "lightkpr v3 message key", 32 bytes)`.
5. Decrypt `ciphertext` with AES-256-GCM, nonce `iv`, additional data `header`. Failure means
   a wrong passphrase or an altered share; try other groups of `threshold` shares if you have
   extras.
6. The plaintext is padded: the first 2 bytes are the message length L (big-endian), then L
   bytes of UTF-8 text, then zeros up to 64, 128, 256, 512, 1024, 2048 or 4096 bytes.

## File mode

When flag bit 1 is set, the secret is a file kept apart from the shares, in a `.lkpr` file. The
shares' plaintext (step 6) is then exactly 32 bytes: the SHA-256 of the whole `.lkpr` file.

| Field | Size | Notes |
|---|---|---|
| magic | 5 | ASCII `LKPRF` |
| version | 1 | `3` |
| setId | 8 | same as on the shares |
| iv | 12 | AES-GCM nonce |
| ciphertext | rest | AES-256-GCM including the 16-byte tag |

1. Open the shares as above, giving the digest D. Check `SHA-256(file) == D`.
2. File key: `HKDF-SHA256(ikm, salt = setId, info = "lightkpr v3 file key", 32 bytes)`, with the
   same input key material as step 3.
3. Decrypt with nonce `iv` and additional data = the first 14 bytes (magic, version, setId).
4. Plaintext: name length (2 bytes, big-endian), file name (UTF-8), type length (1 byte), media
   type (UTF-8), then the file's bytes.

The file's size is not hidden. Files are limited to 50 MB by the site.

## Older shares

Shares made before December 2026 are JSON (`{"v":2,"secretShare":…,"keyShare":…,
"algorithm":…}`). `src/crypto/legacy.ts` reads them; the code that made them is at the
`product-v1` tag.
