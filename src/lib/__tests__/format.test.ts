import { describe, expect, it } from 'vitest';
import { forPdf } from '../format';

describe('forPdf', () => {
  it('keeps printable text and turns accented letters the fonts lack into plain ones', () => {
    expect(forPdf('José Müller')).toBe('José Müller');
    expect(forPdf('Łukasz Wiśniewski')).toBe('Lukasz Wisniewski');
    expect(forPdf('José')).toBe('José');
    expect(forPdf('Al­ice')).toBe('Alice');
    expect(forPdf('a → b')).toBe('a -> b');
  });
  it('never changes meaning: overlays, struck text and other scripts are not printable', () => {
    expect(forPdf('status ≠ alive')).toBeNull();
    expect(forPdf('a ≮ b')).toBeNull();
    expect(forPdf('2̶2̶ 2031')).toBeNull();
    expect(forPdf('Bob⃠')).toBeNull();
    expect(forPdf('张伟')).toBeNull();
    expect(forPdf('Иван')).toBeNull();
  });
});

describe('forPdf with emoji and spacing', () => {
  it('drops emoji and odd spaces instead of losing the whole text', () => {
    expect(forPdf('If I die ❤️ talk first')).toBe('If I die talk first');
    expect(forPdf('Ana 🌻')).toBe('Ana');
    expect(forPdf('a\tb c​d')).toBe('a b cd');
    expect(forPdf('Ελένη')).toBeNull();
  });
});
