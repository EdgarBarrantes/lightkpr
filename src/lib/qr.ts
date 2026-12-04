import QRCode from 'qrcode';
import { SITE, STANDALONE } from './env';

/** The link a share's QR code holds: the restore page with the share after '#', which never leaves the browser. */
export const restoreLink = (share: string) => {
  // The downloaded copy runs from a file, which has no address to link back to.
  const origin = STANDALONE || !window.location.origin.startsWith('http') ? SITE : window.location.origin;
  return `${origin}/restore#${share}`;
};

/** Data URL of a QR code for the share, or null when it is too long to scan reliably. */
export async function shareQr(share: string): Promise<string | null> {
  const link = restoreLink(share);
  if (link.length > 1500) return null;
  try {
    return await QRCode.toDataURL(link, { errorCorrectionLevel: 'M', margin: 1, width: 360, color: { dark: '#14233A', light: '#FFFFFF' } });
  } catch {
    return null;
  }
}
