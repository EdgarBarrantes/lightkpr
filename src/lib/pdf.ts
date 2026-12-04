import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { patternHex, setCode } from './pattern';
import { shareQr } from './qr';

export interface ShareSheet {
  share: string;
  number: number;
  total: number;
  threshold: number;
  setId: string;
  hasPassphrase: boolean;
  holder?: string;
  label?: string;
  /** File mode: the name of the locked .lkpr file this share opens. */
  lockedName?: string;
}

export interface Summary {
  setId: string;
  total: number;
  threshold: number;
  hasPassphrase: boolean;
  label?: string;
  holders: (string | undefined)[];
  lockedName?: string;
}

const hexColor = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const INK = hexColor('#14233A');
const SLATE = hexColor('#526374');
const SEA = hexColor('#1F5C63');
const LAMP = hexColor('#F4B942');
const FOG = hexColor('#DCE3E1');

const W = 595.28;
const H = 841.89;
const LEFT = 56;
const WIDTH = W - 2 * LEFT;

interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
  mono: PDFFont;
}

/** The standard PDF fonts only cover Latin text; anything else becomes '?' instead of failing. */
function safe(font: PDFFont, text: string): string {
  return Array.from(text)
    .map((ch) => {
      try {
        font.encodeText(ch);
        return ch;
      } catch {
        return '?';
      }
    })
    .join('');
}

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of safe(font, text).split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width || !line) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Draws wrapped text with its top at `top`; returns the y of the next line's top. */
function write(page: PDFPage, font: PDFFont, text: string, opts: { x?: number; top: number; size: number; color?: ReturnType<typeof rgb>; width?: number; gap?: number }): number {
  const { x = LEFT, top, size, color = INK, width = WIDTH, gap = 1.35 } = opts;
  let y = top;
  for (const line of wrap(font, text, size, width)) {
    page.drawText(line, { x, y: y - size, size, font, color });
    y -= size * gap;
  }
  return y;
}

async function drawSheet(pdf: PDFDocument, f: Fonts, s: ShareSheet) {
  const page = pdf.addPage([W, H]);

  // Header: name on the left, the set's pattern on the right.
  page.drawText('LightKPR', { x: LEFT, y: H - 62, size: 12, font: f.bold, color: INK });
  const colors = patternHex(s.setId);
  const sq = 12;
  const px = LEFT + WIDTH - colors.length * (sq + 3) + 3;
  colors.forEach((c, i) => page.drawRectangle({ x: px + i * (sq + 3), y: H - 64, width: sq, height: sq, color: hexColor(c) }));
  const code = `Set ${setCode(s.setId)}`;
  page.drawText(code, { x: LEFT + WIDTH - f.regular.widthOfTextAtSize(code, 8), y: H - 78, size: 8, font: f.regular, color: SLATE });

  page.drawRectangle({ x: LEFT, y: H - 100, width: 44, height: 5, color: LAMP });
  let y = write(page, f.bold, `Share ${s.number} of ${s.total}`, { top: H - 112, size: 30 });
  y -= 4;
  if (s.holder) y = write(page, f.regular, `For ${s.holder}`, { top: y, size: 14 }) - 2;
  if (s.label) y = write(page, f.regular, `About: ${s.label}`, { top: y, size: 12, color: SLATE }) - 2;
  y = write(
    page,
    f.regular,
    `Any ${s.threshold} of the ${s.total} shares together open the secret. This share on its own reveals nothing about it.` +
      (s.lockedName ? ` They open a locked file, ${s.lockedName}, which is kept separately: it is needed too.` : '') +
      (s.hasPassphrase ? ' A passphrase is also needed; it is not written on any share.' : ''),
    { top: y - 6, size: 12, gap: 1.45 }
  );
  y -= 16;

  const qr = await shareQr(s.share);
  if (qr) {
    const img = await pdf.embedPng(qr);
    page.drawImage(img, { x: LEFT, y: y - 150, width: 150, height: 150 });
    write(
      page,
      f.regular,
      'Scan with a phone camera to start opening the secret. It opens lightkpr.com/restore with this share filled in; the share itself is never sent anywhere.',
      { x: LEFT + 168, top: y - 14, size: 10, color: SLATE, width: WIDTH - 168, gap: 1.45 }
    );
    y -= 168;
  }

  page.drawText('Share code', { x: LEFT, y: y - 10, size: 10, font: f.bold, color: INK });
  y -= 18;
  const chunk = 76;
  for (let i = 0; i < s.share.length; i += chunk) {
    page.drawText(s.share.slice(i, i + chunk), { x: LEFT, y: y - 8.5, size: 8.5, font: f.mono, color: INK });
    y -= 11;
  }
  y -= 16;

  page.drawRectangle({ x: LEFT, y, width: WIDTH, height: 0.8, color: FOG });
  y -= 14;
  page.drawText('What to do with this paper', { x: LEFT, y: y - 11, size: 11, font: f.bold, color: INK });
  y -= 22;
  const steps = [
    'Keep it somewhere safe and private, apart from the other shares.',
    'Do not copy or photograph it unless the person who gave it to you asks you to.',
    `When it is time to open the secret, ${s.threshold} share holders bring their shares together (on paper or as text)${s.lockedName ? ', with the locked file,' : ''} and go to lightkpr.com/restore. Whoever does the opening will see the secret.`,
    'If lightkpr.com no longer exists, the same page is open source at github.com/EdgarBarrantes/lightkpr and can be run from a copy.',
  ];
  for (const step of steps) {
    page.drawCircle({ x: LEFT + 3, y: y - 6.5, size: 1.8, color: INK });
    y = write(page, f.regular, step, { x: LEFT + 12, top: y, size: 10.5, width: WIDTH - 12, gap: 1.4 }) - 5;
  }

  const foot = `Made on ${new Date().toISOString().slice(0, 10)} with LightKPR (share format LKPR3).`;
  page.drawText(foot, { x: (W - f.regular.widthOfTextAtSize(foot, 8)) / 2, y: 40, size: 8, font: f.regular, color: SEA });
}

async function fonts(pdf: PDFDocument): Promise<Fonts> {
  return {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    mono: await pdf.embedFont(StandardFonts.Courier),
  };
}

/** A page for the person who made the shares: who holds which. It contains no share. */
export async function summaryPdf(s: Summary): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle('LightKPR: who holds the shares');
  pdf.setCreator('LightKPR');
  pdf.setProducer('LightKPR');
  const f = await fonts(pdf);
  const page = pdf.addPage([W, H]);
  page.drawText('LightKPR', { x: LEFT, y: H - 62, size: 12, font: f.bold, color: INK });
  const colors = patternHex(s.setId);
  const sq = 12;
  const px = LEFT + WIDTH - colors.length * (sq + 3) + 3;
  colors.forEach((c, i) => page.drawRectangle({ x: px + i * (sq + 3), y: H - 64, width: sq, height: sq, color: hexColor(c) }));
  page.drawRectangle({ x: LEFT, y: H - 100, width: 44, height: 5, color: LAMP });
  let y = write(page, f.bold, 'Who holds the shares', { top: H - 112, size: 28 });
  y = write(page, f.regular, 'For your own records. This page contains no share and cannot open anything.', { top: y - 4, size: 12, color: SLATE });
  y -= 18;
  const facts: [string, string][] = [
    ['Set', `${setCode(s.setId)} (the colour pattern above is printed on every share)`],
    ['Made on', new Date().toISOString().slice(0, 10)],
    ['Shares', `${s.total} made, any ${s.threshold} open the secret`],
    ['Passphrase', s.hasPassphrase ? 'Yes. It is not written here or on any share.' : 'No'],
  ];
  if (s.label) facts.splice(1, 0, ['About', s.label]);
  if (s.lockedName) facts.push(['Locked file', `${s.lockedName}. Needed together with the shares; keep copies of it.`]);
  for (const [k, v] of facts) {
    page.drawText(k, { x: LEFT, y: y - 11, size: 11, font: f.bold, color: INK });
    y = write(page, f.regular, v, { x: LEFT + 100, top: y, size: 11, width: WIDTH - 100 }) - 6;
  }
  y -= 12;
  page.drawRectangle({ x: LEFT, y, width: WIDTH, height: 0.8, color: FOG });
  y -= 10;
  s.holders.forEach((h, i) => {
    page.drawText(`Share ${i + 1}`, { x: LEFT, y: y - 11, size: 11, font: f.bold, color: INK });
    page.drawText(safe(f.regular, h || '(no name given)'), { x: LEFT + 100, y: y - 11, size: 11, font: f.regular, color: h ? INK : SLATE });
    y -= 22;
  });
  y -= 10;
  write(
    page,
    f.regular,
    `Keep this page private: it says whom to ask for the shares. Anyone who gathers ${s.threshold} of them${s.hasPassphrase ? ' and knows the passphrase' : ''} can open the secret. If you lose this page, nothing is lost: it is only a reminder.`,
    { top: y, size: 10.5, color: SLATE, gap: 1.45 }
  );
  const foot = 'Made with LightKPR. lightkpr.com keeps no copy of anything.';
  page.drawText(foot, { x: (W - f.regular.widthOfTextAtSize(foot, 8)) / 2, y: 40, size: 8, font: f.regular, color: SEA });
  return pdf.save();
}

/** One page per share, so each can be printed and handed over on its own. */
export async function sharesPdf(sheets: ShareSheet[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle('LightKPR shares');
  pdf.setCreator('LightKPR');
  pdf.setProducer('LightKPR');
  const f = await fonts(pdf);
  for (const sheet of sheets) await drawSheet(pdf, f, sheet);
  return pdf.save();
}
