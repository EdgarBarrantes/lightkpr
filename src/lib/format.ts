export const formatSize = (n: number) =>
  n < 1024 ? `${n} bytes` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;

/** A file name safe to save: no folders, no control characters, not empty. */
export function safeFileName(name: string, fallback = 'secret-file'): string {
  // eslint-disable-next-line no-control-regex
  const cleaned = name.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]+/g, '_').replace(/^[.\s]+/, '').trim().slice(0, 150);
  return cleaned || fallback;
}
