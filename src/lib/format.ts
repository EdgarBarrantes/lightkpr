export const formatSize = (n: number) =>
  n < 1024 ? `${n} bytes` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;

/** A file name safe to save: no folders, no control characters, not empty. */
export function safeFileName(name: string, fallback = 'secret-file'): string {
  // eslint-disable-next-line no-control-regex
  const cleaned = name.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]+/g, '_').replace(/^[.\s]+/, '').trim().slice(0, 150);
  return cleaned || fallback;
}

/** Characters the built-in PDF fonts can print (Windows-1252). Names outside it are left blank to write by hand. */
const WIN_ANSI_EXTRA = new Set(Array.from('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'));
const ASCII_LIKE: Record<string, string> = { '→': '->', '←': '<-', '−': '-', '≤': '<=', '≥': '>=', '\t': ' ', '\u202F': ' ', '\u2009': ' ', Ł: 'L', ł: 'l', ı: 'i', Đ: 'D', đ: 'd', Ħ: 'H', ħ: 'h', ŀ: 'l', Ŀ: 'L', ß: 'ss', Ø: 'O', ø: 'o', Ș: 'S', ș: 's', Ț: 'T', ț: 't' };

/**
 * The text as the PDF fonts can print it: letters they lack become their plain form (Ł to L, ő to o).
 * Null when something still cannot be printed (Chinese, Cyrillic...), so the card leaves a line instead.
 */
export function forPdf(raw: string): string | null {
  const text = raw
    .normalize('NFC')
    .replace(/[\u2028\u2029]/g, '\n')
    .replace(/[\u034F\u115F\u1160\u3164\uFFA0]/g, '')
    // Spacing of any kind becomes a plain space; invisible characters, emoji and symbols are dropped,
    // so one heart or arrow does not cost the whole text. Only unprintable letters remain a problem.
    .replace(/[\t\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
    .replace(/[\u00AD\p{Cf}\uFE00-\uFE0F\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}]/gu, '')
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/ +$/gm, '');
  if (printable(text)) return text;
  const out = Array.from(text)
    .map((ch) => (printable(ch) ? ch : (ASCII_LIKE[ch] ?? plainLetter(ch))))
    .join('');
  return printable(out) ? out : null;
}

/**
 * A letter with accents as its base letter (ő to o). Only for letters, and only for ordinary accents:
 * overlays such as the stroke in ≠ or a strike-through change the meaning, so those stay unprintable.
 */
function plainLetter(ch: string): string {
  const d = ch.normalize('NFD');
  const base = d[0];
  const marks = d.slice(1);
  if (!/\p{L}/u.test(base) || !/^[\u0300-\u0333\u0339-\u036F]+$/.test(marks)) return ch;
  return base;
}

export const printable = (text: string) =>
  Array.from(text).every((ch) => {
    const c = ch.codePointAt(0)!;
    return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || c === 10 || WIN_ANSI_EXTRA.has(ch);
  });
