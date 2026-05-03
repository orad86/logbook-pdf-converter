import { describe, it, expect } from 'vitest';
import { formatDate, formatTime, csvEscape, toCsv } from './format';

describe('formatDate', () => {
  it('returns ISO unchanged', () => {
    expect(formatDate('2026-01-05', 'iso')).toBe('2026-01-05');
  });
  it('reformats to US', () => {
    expect(formatDate('2026-01-05', 'us')).toBe('01/05/2026');
  });
  it('reformats to EU', () => {
    expect(formatDate('2026-01-05', 'eu')).toBe('05/01/2026');
  });
});

describe('formatTime', () => {
  it('keeps HH:mm', () => {
    expect(formatTime('05:30', 'hhmm')).toBe('05:30');
  });
  it('converts to decimal hours with 2 dp', () => {
    expect(formatTime('05:30', 'decimal')).toBe('5.50');
    expect(formatTime('12:15', 'decimal')).toBe('12.25');
  });
  it('renders empty for undefined input', () => {
    expect(formatTime(undefined, 'hhmm')).toBe('');
    expect(formatTime(undefined, 'decimal')).toBe('');
  });
});

describe('csvEscape', () => {
  it('passes plain values through', () => {
    expect(csvEscape('TLV', ',')).toBe('TLV');
  });
  it('wraps delimiter-containing values in quotes', () => {
    expect(csvEscape('foo,bar', ',')).toBe('"foo,bar"');
  });
  it('doubles inner quotes', () => {
    expect(csvEscape('he said "hi"', ',')).toBe('"he said ""hi"""');
  });
  it('wraps values with newlines', () => {
    expect(csvEscape('a\nb', ',')).toBe('"a\nb"');
  });
});

describe('toCsv', () => {
  it('produces CRLF-separated rows', () => {
    expect(toCsv([['a', 'b'], ['c', 'd']], ',')).toBe('a,b\r\nc,d');
  });
});
