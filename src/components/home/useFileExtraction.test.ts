/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PdfDocument } from '@/lib/pdf/extract-text';
import type { InputAdapter } from '@/lib/parsers/types';
import type { FlightLeg } from '@/types/flight';

/**
 * The drop → extract → detect → parse pipeline. Previously untested, which
 * is how `files[0]` survived alongside a `multiple` file input for as long
 * as it did.
 */

const extractText = vi.hoisted(() => vi.fn());
const detectFormat = vi.hoisted(() => vi.fn());

vi.mock('@/lib/pdf/extract-text', () => ({ extractText }));
vi.mock('@/lib/parsers/detect', () => ({ detectFormat }));

const { useFileExtraction } = await import('./useFileExtraction');

function leg(date: string, sim = false): FlightLeg {
  return {
    date,
    from: 'LLAA',
    to: 'LLBB',
    outUtc: '06:00',
    inUtc: '07:00',
    nextDayArrival: false,
    totalTime: '1:00',
    aircraftType: 'C650',
    aircraftReg: 'YY-AAA',
    pilotFunction: 'FO',
    isSimulator: sim,
  };
}

function doc(fileName: string, numPages = 1): PdfDocument {
  return { fileName, numPages, pages: [], fullText: '' };
}

/** A File whose size we control without allocating it. */
function file(name: string, size = 1024): File {
  const f = new File([new Uint8Array(8)], name, { type: 'application/pdf' });
  Object.defineProperty(f, 'size', { value: size });
  f.arrayBuffer = () => Promise.resolve(new ArrayBuffer(8));
  return f;
}

function adapterYielding(legs: FlightLeg[], warnings: { location: string; message: string }[] = []) {
  return {
    id: 'test-adapter',
    label: 'Test adapter',
    detect: () => 1,
    parse: () => ({ legs, warnings }),
  } as unknown as InputAdapter;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useFileExtraction', () => {
  it('converts every dropped file, not just the first', async () => {
    // The regression this exists for: the dropzone input carries `multiple`,
    // and this used to take files[0] and discard the rest with no message —
    // a pilot dropping twelve monthly reports got one month and no reason to
    // doubt the export was complete.
    extractText.mockImplementation((_buf: ArrayBuffer, name: string) =>
      Promise.resolve(doc(name)),
    );
    detectFormat.mockImplementation((d: PdfDocument) => ({
      adapter: adapterYielding([leg(d.fileName === 'jan.pdf' ? '2026-01-05' : '2026-02-05')]),
      confidence: 1,
      scores: [],
    }));

    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('jan.pdf'), file('feb.pdf')]);
    });

    await waitFor(() => expect(result.current.state).not.toBeNull());
    expect(result.current.state!.legs.map((l) => l.date)).toEqual(['2026-01-05', '2026-02-05']);
    expect(extractText).toHaveBeenCalledTimes(2);
  });

  it('names a batch by count and a single file by its own name', async () => {
    extractText.mockImplementation((_b: ArrayBuffer, name: string) => Promise.resolve(doc(name)));
    detectFormat.mockReturnValue({ adapter: adapterYielding([leg('2026-01-05')]), confidence: 1, scores: [] });

    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('january.pdf')]);
    });
    expect(result.current.state!.fileName).toBe('january.pdf');

    await act(async () => {
      await result.current.handleFiles([file('a.pdf'), file('b.pdf'), file('c.pdf')]);
    });
    expect(result.current.state!.fileName).toBe('3 reports.pdf');
  });

  it('qualifies warning locations by file across a batch', async () => {
    extractText.mockImplementation((_b: ArrayBuffer, name: string) => Promise.resolve(doc(name)));
    detectFormat.mockReturnValue({
      adapter: adapterYielding([leg('2026-01-05')], [{ location: 'page 1, row 3', message: 'bad date: XX' }]),
      confidence: 1,
      scores: [],
    });

    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('jan.pdf'), file('feb.pdf')]);
    });

    // "page 1, row 3" alone is ambiguous once two reports are in play.
    expect(result.current.state!.warnings.map((w) => w.location)).toEqual([
      'jan.pdf page 1, row 3',
      'feb.pdf page 1, row 3',
    ]);
  });

  it('stops at the manual picker rather than exporting a partial batch', async () => {
    extractText.mockImplementation((_b: ArrayBuffer, name: string) => Promise.resolve(doc(name)));
    detectFormat
      .mockReturnValueOnce({ adapter: adapterYielding([leg('2026-01-05')]), confidence: 1, scores: [] })
      .mockReturnValueOnce({ adapter: null, confidence: 0.2, scores: [] });

    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('good.pdf'), file('mystery.pdf')]);
    });

    expect(result.current.manualPick?.fileName).toBe('mystery.pdf');
    expect(result.current.state).toBeNull();
  });

  it('rejects an oversized file with an actionable message', async () => {
    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('huge.pdf', 40 * 1024 * 1024)]);
    });

    expect(result.current.error).toMatch(/40\.0 MB/);
    expect(result.current.error).toMatch(/limit is 25\.0 MB/);
    expect(extractText).not.toHaveBeenCalled();
  });

  it('rejects a file with too many pages', async () => {
    extractText.mockResolvedValue(doc('long.pdf', 500));
    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('long.pdf')]);
    });

    expect(result.current.error).toMatch(/500 pages/);
    expect(detectFormat).not.toHaveBeenCalled();
  });

  it('surfaces a parser throw inline instead of letting it escape', async () => {
    // onPickAdapter runs only after auto-detect already failed, so it is the
    // least confident path in the app. An unguarded throw here used to reach
    // the ErrorBoundary and replace the whole page.
    extractText.mockResolvedValue(doc('mystery.pdf'));
    detectFormat.mockReturnValue({ adapter: null, confidence: 0.1, scores: [] });

    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('mystery.pdf')]);
    });
    expect(result.current.manualPick).not.toBeNull();

    const exploding = {
      id: 'boom',
      label: 'Boom',
      detect: () => 1,
      parse: () => {
        throw new Error('unexpected token shape');
      },
    } as unknown as InputAdapter;

    act(() => {
      result.current.onPickAdapter(exploding);
    });

    expect(result.current.error).toBe('unexpected token shape');
    expect(result.current.state).toBeNull();
  });

  it('leaves simulator rows unselected by default', async () => {
    extractText.mockResolvedValue(doc('mixed.pdf'));
    detectFormat.mockReturnValue({
      adapter: adapterYielding([leg('2026-01-05'), leg('2026-01-06', true), leg('2026-01-07')]),
      confidence: 1,
      scores: [],
    });

    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('mixed.pdf')]);
    });

    expect([...result.current.state!.selected].sort()).toEqual([0, 2]);
  });

  it('reset clears state, error and the manual pick', async () => {
    extractText.mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useFileExtraction());
    await act(async () => {
      await result.current.handleFiles([file('bad.pdf')]);
    });
    expect(result.current.error).toBe('boom');

    act(() => result.current.reset());
    expect(result.current.error).toBeNull();
    expect(result.current.state).toBeNull();
    expect(result.current.manualPick).toBeNull();
  });
});
