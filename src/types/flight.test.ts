import { describe, it, expect } from 'vitest';
import { addDays, arrivalDate } from './flight';

describe('addDays', () => {
  it('adds positive days', () => {
    expect(addDays('2026-01-05', 1)).toBe('2026-01-06');
    expect(addDays('2026-01-05', 7)).toBe('2026-01-12');
  });
  it('rolls over month boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
  });
  it('rolls over year boundaries', () => {
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
  });
  it('handles leap years', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2025-02-28', 1)).toBe('2025-03-01');
  });
  it('handles negative days', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('returns the input on a malformed date', () => {
    expect(addDays('not-a-date', 1)).toBe('not-a-date');
  });
});

describe('arrivalDate', () => {
  it('returns leg date when same-day', () => {
    expect(arrivalDate({ date: '2026-01-05', nextDayArrival: false })).toBe('2026-01-05');
  });
  it('returns leg date + 1 when next-day', () => {
    expect(arrivalDate({ date: '2026-01-05', nextDayArrival: true })).toBe('2026-01-06');
  });
});
