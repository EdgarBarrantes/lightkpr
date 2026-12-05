import { describe, expect, it } from 'vitest';
import { nextYear, reminderIcs } from '../ics';
import { TEMPLATES, leftovers } from '../templates';

describe('reminders', () => {
  it('makes a yearly all-day event with escaped, folded text', () => {
    const ics = reminderIcs({ title: 'Check your share; it matters', description: 'Line one,\nline two '.repeat(10), start: new Date('2027-12-05T00:00:00Z'), rule: 'FREQ=YEARLY' });
    expect(ics).toContain('DTSTART;VALUE=DATE:20271205\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20271206\r\n');
    expect(ics).toContain('RRULE:FREQ=YEARLY\r\n');
    expect(ics).toContain('SUMMARY:Check your share\\; it matters\r\n');
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.split('\r\n ').join('')).toContain('Line one\\,\\nline two');
  });

  it('next year keeps the month', () => {
    expect(nextYear(new Date(2026, 11, 5)).toISOString().slice(0, 10)).toBe('2027-12-05');
  });
});

describe('templates', () => {
  it('fit in a QR code and flag what is left to fill in', () => {
    for (const t of TEMPLATES) {
      expect(new TextEncoder().encode(t.text).length).toBeLessThan(1000);
      expect(leftovers(t.text).length).toBeGreaterThan(0);
    }
    expect(leftovers('My password: hunter[2024]! seed: [abandon ability]')).toEqual([]);
    expect(leftovers('Master password: [password] and [password]')).toEqual(['[password]']);
  });
});

describe('reminder safety', () => {
  it('lone carriage returns and control characters cannot start new properties', () => {
    const ics = reminderIcs({ title: 'X\rDTSTART;VALUE=DATE:19990101\u0000‮', description: 'a\r\nb', start: new Date('2027-01-01T00:00:00Z'), rule: 'FREQ=YEARLY' });
    expect(ics.split('\r\n').filter((l) => l.startsWith('DTSTART'))).toHaveLength(1);
    // eslint-disable-next-line no-control-regex
    expect(ics).not.toMatch(/[\u0000‮]/);
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics.replace(/\r\n/g, '')).not.toContain('\r');
  });
});
