import { PDFDocument, type PDFPage } from 'pdf-lib';
import { FOG, H, INK, LAMP, LEFT, SEA, SLATE, W, WIDTH, drawSheet, fonts, nameOrLine, safe, wrap, write, type Fonts, type ShareSheet } from '../lib/pdf';
import { setCode } from '../lib/pattern';
import { forPdf } from '../lib/format';

/** Text as the fonts can print it, or a line to write it by hand. */
const pt = (text: string) => forPdf(text) ?? '________________ (write it by hand)';

export interface Kit {
  team: string;
  setId: string;
  total: number;
  threshold: number;
  holders: { name: string; role: string; contact: string; key: boolean }[];
  items: string[];
  when: string;
  before: string;
  after: string;
  leaving: string;
  /** Set code of the kit this one replaces, if any. */
  replaces: string;
  drillDate: string;
  /** The day the kit was made (not the day a PDF was downloaded). */
  made: string;
  drill: string;
  site: string;
}

const host = (site: string) => site.replace(/^https?:\/\//, '');

function heading(page: PDFPage, f: Fonts, title: string, sub: string): number {
  page.drawText('Break Glass by LightKPR', { x: LEFT, y: H - 56, size: 11, font: f.bold, color: INK });
  page.drawRectangle({ x: LEFT, y: H - 88, width: 44, height: 5, color: LAMP });
  let y = write(page, f.bold, title, { top: H - 98, size: 22 });
  y = write(page, f.regular, sub, { top: y - 2, size: 10.5, color: SLATE, gap: 1.35 });
  return y - 8;
}

interface State {
  page: PDFPage;
  y: number;
}

/** A titled block of text; starts a new page when it does not fit. */
function block(pdf: PDFDocument, f: Fonts, state: State, title: string, body: string | string[]) {
  const lines = Array.isArray(body) ? body : [body];
  const bullet = Array.isArray(body);
  // The whole block moves to a new page only if it does not fit in what is left (and fits on a fresh one).
  const height = 26 + lines.reduce((h, l) => h + wrap(f.regular, l, 9.5, bullet ? WIDTH - 11 : WIDTH).length * 9.5 * 1.33 + 3, 0) + 5;
  if (state.y - height < 56 && height < H - 120) {
    state.page = pdf.addPage([W, H]);
    state.y = H - 56;
  }
  state.page.drawRectangle({ x: LEFT, y: state.y, width: WIDTH, height: 0.6, color: FOG });
  state.y -= 9;
  state.page.drawText(safe(f.bold, title), { x: LEFT, y: state.y - 10.5, size: 10.5, font: f.bold, color: INK });
  state.y -= 17;
  for (const line of lines) {
    if (state.y < 64) {
      state.page = pdf.addPage([W, H]);
      state.y = H - 56;
    }
    if (bullet) state.page.drawCircle({ x: LEFT + 3, y: state.y - 5.8, size: 1.6, color: INK });
    state.y = write(state.page, f.regular, line, { x: bullet ? LEFT + 11 : LEFT, top: state.y, size: 9.5, width: bullet ? WIDTH - 11 : WIDTH, gap: 1.33 }) - 3;
  }
  state.y -= 5;
}

const holderLine = (h: Kit['holders'][number], i: number, you: boolean) => {
  const name = h.name ? nameOrLine(h.name) : '';
  const who = h.key ? `${name ? `${name} (with a security key)` : 'a security key'}` : name || 'not named';
  return `Share ${i + 1}: ${who}${h.role ? `, ${pt(h.role)}` : ''}${h.contact ? `, ${pt(h.contact)}` : ''}${you ? '   (this kit)' : ''}`;
};

function procedure(pdf: PDFDocument, f: Fonts, k: Kit, forHolder?: number) {
  const start = pdf.getPageCount();
  const page = pdf.addPage([W, H]);
  const sub =
    `Set ${setCode(k.setId)}. Made ${k.made}. Any ${k.threshold} of ${k.total} holders open the kit together.` +
    (k.replaces ? ` This kit replaces set ${k.replaces}: destroy those papers.` : '');
  const state: State = { page, y: heading(page, f, `${pt(k.team)}: break-glass procedure`, sub) };
  block(pdf, f, state, 'When to break the glass', k.when ? pt(k.when) : 'Only when normal access is lost and cannot be restored in time.');
  if (k.before) block(pdf, f, state, 'Before opening it', pt(k.before));
  block(pdf, f, state, 'How to open it', [
    `Bring together ${k.threshold} holders from the list below, with their shares (paper or code).`,
    `Go to ${host(k.site)}/restore (lightkpr.com/restore opens the same shares). Once loaded it works offline, and nothing is sent anywhere.`,
    'Scan each QR code, or type or paste each share code. A share locked with a security key needs that key, its paper and the key\'s PIN.',
    'One person reads the credentials while the others watch. Use only what the emergency needs.',
  ]);
  block(pdf, f, state, 'After using it', k.after ? pt(k.after) : 'Change every credential that was used or seen, and make a new kit.');
  if (k.leaving) block(pdf, f, state, 'When a holder leaves', pt(k.leaving));
  block(pdf, f, state, 'Practice', k.drill);
  block(pdf, f, state, 'Who holds a share', k.holders.map((h, i) => holderLine(h, i, forHolder === i)));
  if (k.items.length) block(pdf, f, state, 'What the kit opens (names only, no secrets)', [k.items.map(pt).join(', ')]);
  drawUseLog(pdf, f, k, forHolder !== undefined);
  // Every page of the procedure says which kit it belongs to, so loose pages can be put back together.
  const pages = pdf.getPages().slice(start);
  pages.forEach((p, i) => {
    const foot = `Break Glass by LightKPR. Set ${setCode(k.setId)}, procedure page ${i + 1} of ${pages.length}. ${host(k.site)} keeps no copy of anything.`;
    p.drawText(foot, { x: (W - f.regular.widthOfTextAtSize(foot, 8)) / 2, y: 36, size: 8, font: f.regular, color: SEA });
  });
}

/** A page to fill in by hand every time the kit is opened, practice runs included. */
function drawUseLog(pdf: PDFDocument, f: Fonts, k: Kit, spare: boolean) {
  const page = pdf.addPage([W, H]);
  const sub = spare
    ? `Set ${setCode(k.setId)}. A spare copy: the team's log is the one kept with the team procedure. Use this one only if that is out of reach, and copy the line over afterwards.`
    : `Set ${setCode(k.setId)}. The team's log: fill in a line every time the kit is opened, practice runs included. Keep it with this procedure. Names only, never a password.`;
  let y = heading(page, f, spare ? 'Use log (spare copy)' : 'Use log', sub);
  const cols: [string, number][] = [
    ['Date', 0.13],
    ['Who opened it', 0.22],
    ['Why', 0.27],
    ['Accounts used (names)', 0.24],
    ['Changed?', 0.14],
  ];
  let x = LEFT;
  for (const [label, w] of cols) {
    page.drawText(label, { x: x + 3, y: y - 12, size: 9.5, font: f.bold, color: INK });
    x += w * WIDTH;
  }
  y -= 18;
  const rowH = 30;
  for (let r = 0; r < 18 && y - rowH > 50; r++) {
    page.drawRectangle({ x: LEFT, y: y - rowH, width: WIDTH, height: rowH, borderColor: FOG, borderWidth: 0.6 });
    let cx = LEFT;
    for (const [, w] of cols.slice(0, -1)) {
      cx += w * WIDTH;
      page.drawLine({ start: { x: cx, y }, end: { x: cx, y: y - rowH }, thickness: 0.6, color: FOG });
    }
    y -= rowH;
  }
}

/** One holder's kit: their share, then the procedure and the use log. */
export async function holderKitPdf(sheet: ShareSheet, kit: Kit, index: number): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${kit.team}: break-glass kit, share ${index + 1}`);
  pdf.setCreator('LightKPR');
  pdf.setProducer('LightKPR');
  const f = await fonts(pdf);
  await drawSheet(pdf, f, sheet);
  procedure(pdf, f, kit, index);
  return pdf.save();
}

/** The team's copy: the procedure, the roster and the use log, without any share. */
export async function teamSummaryPdf(kit: Kit): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${kit.team}: break-glass procedure`);
  pdf.setCreator('LightKPR');
  pdf.setProducer('LightKPR');
  const f = await fonts(pdf);
  procedure(pdf, f, kit);
  return pdf.save();
}
