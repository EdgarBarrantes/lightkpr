import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { patternHex, setCode } from './pattern';
import { shareQr } from './qr';
import { forPdf } from './format';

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
  /** The share is locked with a security key (crypto/keyshare.ts). */
  keyLocked?: boolean;
  /** Who made the shares, and when they should be opened: in the maker's words. */
  from?: string;
  when?: string;
  /** The other holders, when the maker chose to list them. */
  others?: { number: number; name?: string; key?: boolean }[];
  /** Break Glass kits use their own header and wording. */
  brand?: 'breakglass';
  /** Where to open the shares, e.g. https://breakglass.lightkpr.com (default lightkpr.com). */
  site?: string;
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

export const hexColor = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
export const INK = hexColor('#14233A');
export const SLATE = hexColor('#526374');
export const SEA = hexColor('#1F5C63');
export const LAMP = hexColor('#8C6A2E');
export const FOG = hexColor('#DCE3E1');

export const W = 595.28;
export const H = 841.89;
export const LEFT = 56;
export const WIDTH = W - 2 * LEFT;

export interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
  mono: PDFFont;
}

/** The standard PDF fonts only cover Latin text; anything else becomes '?' instead of failing. */
export function safe(font: PDFFont, text: string): string {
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

export function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const fits = (t: string) => font.widthOfTextAtSize(t, size) <= width;
  const lines: string[] = [];
  for (const paragraph of text.split(/\r\n|\r|\n/).map((p) => safe(font, p))) {
    let line = '';
    for (let word of paragraph.split(' ')) {
      // A word wider than the line is cut, so nothing runs off the page.
      while (!fits(word)) {
        let cut = word.length - 1;
        while (cut > 1 && !fits(word.slice(0, cut))) cut--;
        if (line) lines.push(line);
        lines.push(word.slice(0, cut));
        line = '';
        word = word.slice(cut);
      }
      const next = line ? `${line} ${word}` : word;
      if (fits(next) || !line) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** A name for the card: as typed, or a line to write it on by hand. */
export const nameOrLine = (name: string) => forPdf(name) ?? '________________ (write the name by hand)';

/** Draws wrapped text with its top at `top`; returns the y of the next line's top. */
export function write(page: PDFPage, font: PDFFont, text: string, opts: { x?: number; top: number; size: number; color?: ReturnType<typeof rgb>; width?: number; gap?: number }): number {
  const { x = LEFT, top, size, color = INK, width = WIDTH, gap = 1.35 } = opts;
  let y = top;
  for (const line of wrap(font, text, size, width)) {
    page.drawText(line, { x, y: y - size, size, font, color });
    y -= size * gap;
  }
  return y;
}

export async function drawSheet(pdf: PDFDocument, f: Fonts, s: ShareSheet) {
  const glass = s.brand === 'breakglass';
  const site = (s.site ?? 'https://lightkpr.com').replace(/^https?:\/\//, '');
  const pages: PDFPage[] = [];
  let page = pdf.addPage([W, H]);
  pages.push(page);
  const BOTTOM = 48;
  /** Starts a new page when fewer than `need` points are left; returns the top to write at. */
  const room = (y: number, need: number) => {
    if (y - need >= BOTTOM) return y;
    page = pdf.addPage([W, H]);
    pages.push(page);
    page.drawText(`Share ${s.number} of ${s.total}, continued`, { x: LEFT, y: H - 62, size: 10, font: f.bold, color: SLATE });
    return H - 84;
  };

  // Header: name on the left, the set's pattern on the right.
  page.drawText(glass ? 'Break Glass by LightKPR' : 'LightKPR', { x: LEFT, y: H - 62, size: 12, font: f.bold, color: INK });
  const colors = patternHex(s.setId);
  const sq = 12;
  const px = LEFT + WIDTH - colors.length * (sq + 3) + 3;
  colors.forEach((c, i) => page.drawRectangle({ x: px + i * (sq + 3), y: H - 64, width: sq, height: sq, color: hexColor(c) }));
  const code = `Set ${setCode(s.setId)}`;
  page.drawText(code, { x: LEFT + WIDTH - f.regular.widthOfTextAtSize(code, 8), y: H - 78, size: 8, font: f.regular, color: SLATE });

  page.drawRectangle({ x: LEFT, y: H - 100, width: 44, height: 5, color: LAMP });
  let y = write(page, f.bold, `Share ${s.number} of ${s.total}`, { top: H - 110, size: 27 });
  y -= 4;
  const holder = s.holder ? nameOrLine(s.holder) : '';
  // A From the fonts cannot print is left out (the generic intro reads fine), not given a line.
  const from = s.from ? (forPdf(s.from) ?? '') : '';
  const who = glass ? (holder ? `For ${holder}` : '') : [holder && `For ${holder}`, from && `from ${from}`].filter(Boolean).join(', ');
  if (who) y = write(page, f.regular, who.charAt(0).toUpperCase() + who.slice(1), { top: y, size: 14 }) - 2;
  if (s.label && !glass) y = write(page, f.regular, `About: ${forPdf(s.label) ?? '________________'}`, { top: y, size: 12, color: SLATE }) - 2;
  const intro = glass
    ? `Your share of the emergency access kit of ${(s.from && forPdf(s.from)) || 'the team'}. Any ${s.threshold} of the ${s.total} holders together can open it; this share on its own reveals nothing. When and how to open it is on the procedure page.`
    : `${from ? `${from} split a secret into ${s.total} shares and trusted you with one.` : `A secret was split into ${s.total} shares, and this is one of them.`} Any ${s.threshold} of the shares together open it. This share on its own reveals nothing.` +
      (s.lockedName ? ` They open a locked file, ${forPdf(s.lockedName) ?? 'a .lkpr file'}, which is kept separately: it is needed too.` : '') +
      (s.hasPassphrase ? ' A passphrase is also needed; it is not written on any share.' : '');
  y = write(page, f.regular, intro, { top: y - 6, size: 12, gap: 1.45 });
  if (s.when && !glass) {
    y -= 10;
    const when = (forPdf(s.when) ?? 'Written by hand:\n\n\n').replace(/\n{3,}/g, '\n\n');
    let lines = wrap(f.regular, when, 12, WIDTH - 28);
    // The box continues on the next page if it is long, so no line is ever lost.
    let title = 'When to open it';
    while (lines.length) {
      y = room(y, 26 + 2 * 12 * 1.35);
      const fit = Math.max(1, Math.min(lines.length, Math.floor((y - BOTTOM - 38) / (12 * 1.35))));
      const h = 34 + fit * 12 * 1.35;
      page.drawRectangle({ x: LEFT, y: y - h, width: WIDTH, height: h, color: hexColor('#FBF1DA') });
      page.drawText(title, { x: LEFT + 14, y: y - 20, size: 10, font: f.bold, color: INK });
      lines.slice(0, fit).forEach((line, n) =>
        page.drawText(line, { x: LEFT + 14, y: y - 26 - 12 - n * 12 * 1.35, size: 12, font: f.regular, color: INK })
      );
      lines = lines.slice(fit);
      title = 'When to open it (continued)';
      y -= h;
    }
  }
  if (s.keyLocked) {
    y -= 12;
    y = room(y, 80);
    page.drawText('Locked with a security key', { x: LEFT, y: y - 11, size: 11, font: f.bold, color: SEA });
    y = write(
      page,
      f.regular,
      `This share only works together with one particular security key (a YubiKey or similar), labelled "${glass ? 'Break-glass' : 'LightKPR'} share ${s.number} of ${s.total}, set ${setCode(s.setId)}", and its PIN. When opening, plug in the key at ${site}/restore and follow the browser. It works on the website, not in a downloaded copy of LightKPR. Keep the key and this paper where they can be found.`,
      { top: y - 16, size: 10.5, gap: 1.4 }
    );
  }
  y -= 10;

  const named = (s.others ?? []).filter((o) => o.name || o.key);
  const othersText = named
    .map((o) => {
      const who = o.name ? nameOrLine(o.name) : '';
      return `Share ${o.number}: ${o.key ? (who ? `${who} (security key)` : 'a security key') : who}`;
    })
    .join(';   ');
  let othersDone = false;
  const qr = await shareQr(s.share);
  // The longest codes (near the limit, or locked with a key) are printed larger so they still scan.
  const QR = s.share.length > 1450 ? (s.keyLocked ? 156 : 168) : 118;
  if (qr) {
    y = room(y, QR + 12);
    const img = await pdf.embedPng(qr);
    page.drawImage(img, { x: LEFT, y: y - QR, width: QR, height: QR });
    const sideTop = write(
      page,
      f.regular,
      s.keyLocked
        ? `On a computer, open ${site}/restore and use "Scan a QR code" with the webcam, or type the code below; then unlock it with the key. The share itself is never sent anywhere.`
        : `Scan with a phone camera to start opening the ${glass ? 'kit' : 'secret'}. It opens ${site}/restore with this share filled in; the share itself is never sent anywhere.`,
      { x: LEFT + QR + 18, top: y - 14, size: 10, color: SLATE, width: WIDTH - QR - 18, gap: 1.45 }
    );
    // The other holders fit in the space beside the QR code when the list is short: one page saved.
    if (named.length) {
      const sideW = WIDTH - QR - 18;
      const lines = wrap(f.regular, othersText, 9.5, sideW);
      if (sideTop - 14 - lines.length * 12.5 > y - QR) {
        page.drawText('The other shares', { x: LEFT + QR + 18, y: sideTop - 18, size: 9.5, font: f.bold, color: INK });
        lines.forEach((line, n) => page.drawText(line, { x: LEFT + QR + 18, y: sideTop - 32 - n * 12.5, size: 9.5, font: f.regular, color: INK }));
        othersDone = true;
      }
    }
    y -= QR + 14;
  }

  y = room(y, 40);
  page.drawText('Share code', { x: LEFT, y: y - 10, size: 10, font: f.bold, color: INK });
  y -= 18;
  let codePage = page;
  // Long codes are set smaller so a QR-sized share still fits on one page.
  const long = s.share.length > 900;
  const size = long ? 7.6 : 8.5;
  const chunk = Math.floor(WIDTH / (size * 0.6));
  for (let i = 0; i < s.share.length; i += chunk) {
    y = room(y, size + 2);
    if (page !== codePage) {
      codePage = page;
      page.drawText('Share code, continued: carry on from the last line on the page before', { x: LEFT, y: y - 9, size: 9, font: f.bold, color: SLATE });
      y -= 18;
    }
    page.drawText(s.share.slice(i, i + chunk), { x: LEFT, y: y - size, size, font: f.mono, color: INK });
    y -= size + 1.7;
  }
  y -= 10;

  y = room(y, 90);
  page.drawRectangle({ x: LEFT, y, width: WIDTH, height: 0.8, color: FOG });
  y -= 9;
  page.drawText('What to do with this paper', { x: LEFT, y: y - 11, size: 11, font: f.bold, color: INK });
  y -= 17;
  const steps = [
    'Keep it somewhere safe and private, apart from the other shares.',
    'Do not copy or photograph it unless the person who gave it to you asks you to.',
    s.keyLocked
      ? `Once a year, ${qr ? 'scan it, or type the code,' : 'type or paste the code'} at ${site}/restore on a computer and unlock it with the key and its PIN: that checks the paper, the key and the PIN. One share alone opens nothing.`
      : `Once a year, check it still reads: ${qr ? 'scan it, or type the code' : 'type or paste the code'} at ${site}/restore. One share alone opens nothing.`,
    glass
      ? 'When it is time, follow the procedure page.'
      : `When it is time to open the secret, ${s.threshold} share holders bring their shares together (on paper or as text)${s.lockedName ? ', with the locked file,' : ''} and go to ${site}/restore. Whoever does the opening will see the secret.`,
    s.keyLocked
      ? `If ${site} no longer exists, the share can still be opened with the key, but it takes someone comfortable with computers: the method is under "Key shares" in docs/FORMAT.md at github.com/EdgarBarrantes/lightkpr.`
      : `If ${site} no longer exists, ask someone comfortable with computers to run the open-source copy from github.com/EdgarBarrantes/lightkpr.`,
  ];
  for (const step of steps) {
    // Each step stays whole: measured before it is drawn.
    y = room(y, wrap(f.regular, step, 9.5, WIDTH - 12).length * 9.5 * 1.28 + 2);
    page.drawCircle({ x: LEFT + 3, y: y - 6.5, size: 1.8, color: INK });
    y = write(page, f.regular, step, { x: LEFT + 12, top: y, size: 9.5, width: WIDTH - 12, gap: 1.28 }) - 2;
  }
  if (named.length && !othersDone) {
    // One wrapped paragraph under the steps, split into lines that continue on the next page when needed.
    const lines = wrap(f.regular, `The other shares:   ${othersText}`, 9.5, WIDTH);
    y -= 4;
    for (const [n, line] of lines.entries()) {
      y = room(y, 13);
      if (n === 0) {
        const label = 'The other shares:';
        page.drawText(label, { x: LEFT, y: y - 9.5, size: 9.5, font: f.bold, color: INK });
        page.drawText(line.slice(label.length), { x: LEFT + f.bold.widthOfTextAtSize(label, 9.5), y: y - 9.5, size: 9.5, font: f.regular, color: INK });
      } else page.drawText(line, { x: LEFT, y: y - 9.5, size: 9.5, font: f.regular, color: INK });
      y -= 12.5;
    }
  }

  const date = new Date().toISOString().slice(0, 10);
  pages.forEach((p, i) => {
    const foot = `Made on ${date} with LightKPR (share format ${s.keyLocked ? 'LKPRK3' : 'LKPR3'}).${pages.length > 1 ? ` Page ${i + 1} of ${pages.length}: keep the pages together.` : ''}`;
    p.drawText(foot, { x: (W - f.regular.widthOfTextAtSize(foot, 8)) / 2, y: 40, size: 8, font: f.regular, color: SEA });
  });
}

export async function fonts(pdf: PDFDocument): Promise<Fonts> {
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
  let page = pdf.addPage([W, H]);
  const room = (y: number, need: number) => {
    if (y - need >= 56) return y;
    page = pdf.addPage([W, H]);
    page.drawText(`Who holds the shares (set ${setCode(s.setId)}), continued`, { x: LEFT, y: H - 62, size: 10, font: f.bold, color: SLATE });
    return H - 84;
  };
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
  if (s.label) facts.splice(1, 0, ['About', forPdf(s.label) ?? '________________ (write it by hand)']);
  if (s.lockedName) facts.push(['Locked file', `${forPdf(s.lockedName) ?? 'the .lkpr file saved with the shares'}. Needed together with the shares; keep copies of it.`]);
  for (const [k, v] of facts) {
    page.drawText(k, { x: LEFT, y: y - 11, size: 11, font: f.bold, color: INK });
    y = write(page, f.regular, v, { x: LEFT + 100, top: y, size: 11, width: WIDTH - 100 }) - 6;
  }
  y -= 12;
  page.drawRectangle({ x: LEFT, y, width: WIDTH, height: 0.8, color: FOG });
  y -= 10;
  s.holders.forEach((h, i) => {
    const text = h ? nameOrLine(h) : '(no name given)';
    y = room(y, wrap(f.regular, text, 11, WIDTH - 100).length * 11 * 1.35 + 8);
    page.drawText(`Share ${i + 1}`, { x: LEFT, y: y - 11, size: 11, font: f.bold, color: INK });
    y = write(page, f.regular, text, { x: LEFT + 100, top: y, size: 11, width: WIDTH - 100, color: h ? INK : SLATE }) - 7;
  });
  y -= 10;
  y = room(y, 60);
  write(
    page,
    f.regular,
    `Keep this page private: it says whom to ask for the shares. Anyone who gathers ${s.threshold} of them${s.hasPassphrase ? ' and knows the passphrase' : ''} can open the secret. If you lose this page, nothing is lost: it is only a reminder.`,
    { top: y, size: 10.5, color: SLATE, gap: 1.45 }
  );
  const all = pdf.getPages();
  all.forEach((p, i) => {
    const foot = `Made with LightKPR, set ${setCode(s.setId)}.${all.length > 1 ? ` Page ${i + 1} of ${all.length}.` : ''} lightkpr.com keeps no copy of anything.`;
    p.drawText(foot, { x: (W - f.regular.widthOfTextAtSize(foot, 8)) / 2, y: 40, size: 8, font: f.regular, color: SEA });
  });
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
