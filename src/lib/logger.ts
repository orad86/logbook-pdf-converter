/**
 * Privacy-safe in-memory logger.
 *
 * Holds the last N events in a ring buffer for the lifetime of the
 * browser tab. Logs to console too (visible in DevTools). **Never
 * uploads anywhere** — same privacy promise as the rest of the app.
 *
 * Events are exposed via the debug pane (?debug=1) and the 'Copy
 * diagnostics' button so users can paste them into a GitHub issue
 * without a server-side log path.
 *
 * Usage:
 *
 *   import { log } from '@/lib/logger';
 *   log.info('parser.row.skip', { reason: 'no date' });
 *   log.warn('export.mapping.invalid', { adapterId, error: e.message });
 *   log.error('pdf.extract.failed', { fileName }, err);
 *
 * Conventions:
 * - Event name uses dotted lowercase (`module.action.outcome`).
 * - Fields object should be **small primitives** — never PDF content,
 *   never PII. The privacy story depends on what we choose to log.
 * - Errors are logged separately so the buffer is JSON-serialisable
 *   for clipboard export.
 */

export type LogLevel = 'info' | 'warn' | 'error';

/**
 * Reduce a filename to its extension, e.g. `Harris_Daniel_Nov2025.pdf` →
 * `*.pdf`.
 *
 * Operator reports are named after the pilot far more often than not, so the
 * filename is the one piece of personal data that reaches this module. It
 * matters because the debug pane's "Copy diagnostics" button builds a
 * clipboard payload out of the log, and both the support page and
 * PARSER_NOTES tell users to paste that into a public GitHub issue. Logging
 * the raw name would route personal data off the device by way of the user's
 * own clipboard — a different path to the same broken promise.
 *
 * The size is logged alongside and is enough to tell two files apart within
 * a session, which is all the log is used for.
 */
export function redactFilename(name: string): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return '*';
  const ext = name.slice(dot + 1).toLowerCase();
  return /^[a-z0-9]{1,8}$/.test(ext) ? `*.${ext}` : '*';
}

export interface LogEntry {
  /** Wall-clock time in epoch ms when the event was recorded. */
  timestamp: number;
  /** ISO 8601 string for human-friendly clipboard output. */
  iso: string;
  level: LogLevel;
  /** Dotted lowercase event name. */
  event: string;
  /** Structured key-value pairs. Must contain only small primitives. */
  fields?: Record<string, string | number | boolean | null>;
  /** Pre-formatted error.toString() + stack, when available. */
  errorMessage?: string;
  errorStack?: string;
}

interface LoggerOptions {
  /** Ring-buffer size. Older entries are dropped silently. */
  capacity?: number;
  /** Mirror to the browser console (default: true). */
  mirrorConsole?: boolean;
}

const DEFAULT_CAPACITY = 200;

class Logger {
  private buffer: LogEntry[] = [];
  private capacity: number;
  private mirror: boolean;
  private subscribers = new Set<() => void>();

  constructor(opts: LoggerOptions = {}) {
    this.capacity = opts.capacity ?? DEFAULT_CAPACITY;
    this.mirror = opts.mirrorConsole ?? true;
  }

  info(event: string, fields?: LogEntry['fields']): void {
    this.push({ level: 'info', event, fields });
  }

  warn(event: string, fields?: LogEntry['fields']): void {
    this.push({ level: 'warn', event, fields });
  }

  error(event: string, fields?: LogEntry['fields'], error?: unknown): void {
    const entry: Omit<LogEntry, 'timestamp' | 'iso'> = { level: 'error', event, fields };
    if (error instanceof Error) {
      entry.errorMessage = `${error.name}: ${error.message}`;
      entry.errorStack = error.stack;
    } else if (error !== undefined) {
      entry.errorMessage = String(error);
    }
    this.push(entry);
  }

  /** Snapshot the current buffer. Caller gets a copy; mutations don't
   *  affect the live log. */
  entries(): LogEntry[] {
    return [...this.buffer];
  }

  /** Clear the buffer. */
  clear(): void {
    this.buffer = [];
    this.notify();
  }

  /** Subscribe to buffer changes for live UI rendering. Returns an
   *  unsubscribe fn. */
  subscribe(fn: () => void): () => void {
    this.subscribers.add(fn);
    return () => {
      this.subscribers.delete(fn);
    };
  }

  /** Pretty-printed markdown blob suitable for clipboard / issue paste. */
  toMarkdown(): string {
    if (this.buffer.length === 0) return '_(no log entries)_';
    const lines: string[] = ['```'];
    for (const e of this.buffer) {
      const fields = e.fields ? ` ${JSON.stringify(e.fields)}` : '';
      lines.push(`${e.iso} [${e.level.toUpperCase()}] ${e.event}${fields}`);
      if (e.errorMessage) lines.push(`  ${e.errorMessage}`);
      if (e.errorStack) lines.push(e.errorStack.split('\n').map((l) => `  ${l}`).join('\n'));
    }
    lines.push('```');
    return lines.join('\n');
  }

  private push(partial: Omit<LogEntry, 'timestamp' | 'iso'>): void {
    const now = Date.now();
    const entry: LogEntry = {
      timestamp: now,
      iso: new Date(now).toISOString(),
      ...partial,
    };
    this.buffer.push(entry);
    if (this.buffer.length > this.capacity) this.buffer.shift();

    if (this.mirror) {
      const fn = entry.level === 'error' ? console.error : entry.level === 'warn' ? console.warn : console.info;
      fn(`[${entry.event}]`, entry.fields ?? '', entry.errorMessage ?? '');
    }
    this.notify();
  }

  private notify(): void {
    for (const fn of this.subscribers) fn();
  }
}

export const log = new Logger();

/** Test seam: replace the singleton's internals. Not exported from
 *  the package; only consumed by `logger.test.ts`. */
export function __resetForTests(): void {
  log.clear();
}
