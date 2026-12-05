import QRCode from 'qrcode';
import { SITE, STANDALONE } from './env';

/** The link a share's QR code holds: the restore page with the share after '#', which never leaves the browser. */
export const restoreLink = (share: string) => {
  // The downloaded copy runs from a file, which has no address to link back to.
  const origin = STANDALONE || !window.location.origin.startsWith('http') ? SITE : window.location.origin;
  return `${origin}/restore#${share}`;
};

/** Text up to this many UTF-8 bytes still gets QR codes (its shares are padded to 1024 bytes). */
export const QR_TEXT_LIMIT = 1022;

/** Data URL of a QR code for the share, or null when it is too long to scan reliably. */
export async function shareQr(share: string): Promise<string | null> {
  const link = restoreLink(share);
  // Enough for a 1024-byte share, plain or locked with a security key, behind https://breakglass.lightkpr.com/restore#.
  // Headroom for security keys with long credential ids.
  if (link.length > 1900) return null;
  try {
    // Whole pixels per module and the standard 4-module quiet zone, so print and scanners stay sharp.
    // Long links use level L: fewer, larger modules scan better from paper than extra redundancy helps.
    return await QRCode.toDataURL(link, { errorCorrectionLevel: link.length > 1200 ? 'L' : 'M', margin: 4, scale: 4, color: { dark: '#14233A', light: '#FFFFFF' } });
  } catch {
    return null;
  }
}
