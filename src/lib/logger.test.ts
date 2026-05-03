import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { log, __resetForTests } from './logger';

beforeEach(() => {
  __resetForTests();
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('logger', () => {
  it('records info / warn / error entries with timestamps', () => {
    log.info('test.info', { foo: 'bar' });
    log.warn('test.warn', { n: 1 });
    log.error('test.error', { ok: false }, new Error('boom'));
    const e = log.entries();
    expect(e).toHaveLength(3);
    expect(e[0]!.level).toBe('info');
    expect(e[0]!.event).toBe('test.info');
    expect(e[0]!.fields).toEqual({ foo: 'bar' });
    expect(e[2]!.errorMessage).toBe('Error: boom');
    expect(e[2]!.errorStack).toBeTypeOf('string');
    for (const entry of e) {
      expect(entry.iso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(entry.timestamp).toBeGreaterThan(0);
    }
  });

  it('mirrors to the appropriate console method', () => {
    log.info('a');
    log.warn('b');
    log.error('c', undefined, new Error('x'));
    expect(console.info).toHaveBeenCalledOnce();
    expect(console.warn).toHaveBeenCalledOnce();
    expect(console.error).toHaveBeenCalledOnce();
  });

  it('caps the buffer at the configured capacity (default 200)', () => {
    for (let i = 0; i < 250; i++) log.info('test.flood', { i });
    const e = log.entries();
    expect(e).toHaveLength(200);
    // Oldest dropped: first surviving entry should be i=50.
    expect(e[0]!.fields).toEqual({ i: 50 });
  });

  it('notifies subscribers on every push', () => {
    const sub = vi.fn();
    const unsub = log.subscribe(sub);
    log.info('a');
    log.info('b');
    expect(sub).toHaveBeenCalledTimes(2);
    unsub();
    log.info('c');
    expect(sub).toHaveBeenCalledTimes(2);
  });

  it('toMarkdown produces a fenced block of formatted entries', () => {
    log.info('hello.world', { n: 1 });
    log.error('failure', { what: 'x' }, new Error('boom'));
    const md = log.toMarkdown();
    expect(md.startsWith('```')).toBe(true);
    expect(md).toContain('[INFO] hello.world');
    expect(md).toContain('[ERROR] failure');
    expect(md).toContain('Error: boom');
  });

  it('toMarkdown returns a placeholder when empty', () => {
    expect(log.toMarkdown()).toBe('_(no log entries)_');
  });

  it('clear empties the buffer and notifies', () => {
    log.info('a');
    const sub = vi.fn();
    log.subscribe(sub);
    log.clear();
    expect(log.entries()).toHaveLength(0);
    expect(sub).toHaveBeenCalledOnce();
  });
});
