/** Colours for a set's pattern: the same for every share of one secret, different between secrets. */
export function patternColors(setId: string): string[] {
  const bytes = setId.match(/../g)!.map((h) => parseInt(h, 16));
  return bytes.map((b, i) => `hsl(${Math.round((b / 256) * 360)} ${i % 2 ? 52 : 62}% ${i % 2 ? 46 : 58}%)`);
}

/** Short readable form of a set id, printed next to the pattern. */
export const setCode = (setId: string) => setId.slice(0, 4).toUpperCase() + '-' + setId.slice(4, 8).toUpperCase();

/** Same colours as hex, for the PDF. */
export function patternHex(setId: string): string[] {
  return patternColors(setId).map((c) => {
    const [h, s, l] = c.match(/[\d.]+/g)!.map(Number);
    const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(v * 255).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  });
}
