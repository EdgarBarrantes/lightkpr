/** A calendar file (.ics) with one all-day event that repeats. It never contains a share or a secret. */
export interface Reminder {
  title: string;
  description: string;
  /** First occurrence. */
  start: Date;
  /** iCalendar recurrence, for example "FREQ=YEARLY". */
  rule: string;
  /** When the calendar should notify, relative to the start of the day (default 9:00 on the day). */
  alarm?: string;
}

const esc = (s: string) =>
  s
    .replace(/\r\n|\r|\n|\u2028|\u2029/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B-\x1F\x7F-\x9F\p{Cf}]/gu, '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
const day = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '');

/** Lines longer than 75 octets are folded, as RFC 5545 asks. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let len = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (len + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      len = 0;
    }
    cur += ch;
    len += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function reminderIcs(r: Reminder): string {
  const end = new Date(r.start.getTime() + 86_400_000);
  const uid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LightKPR//Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}@lightkpr.com`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${day(r.start)}`,
    `DTEND;VALUE=DATE:${day(end)}`,
    `RRULE:${r.rule}`,
    `SUMMARY:${esc(r.title)}`,
    `DESCRIPTION:${esc(r.description)}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(r.title)}`,
    `TRIGGER;RELATED=START:${r.alarm ?? 'PT9H'}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** The same day next year (a year from today when not given). */
export function nextYear(from = new Date()): Date {
  // 29 February becomes 28 February.
  const date = from.getMonth() === 1 && from.getDate() === 29 ? 28 : from.getDate();
  return new Date(Date.UTC(from.getFullYear() + 1, from.getMonth(), date));
}
