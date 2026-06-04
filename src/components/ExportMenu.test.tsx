/** @vitest-environment jsdom */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ExportMenu from './ExportMenu';
import type { FlightLeg } from '@/types/flight';

const flight: FlightLeg = {
  date: '2026-01-05',
  from: 'LLAA',
  to: 'LLBB',
  outUtc: '06:55',
  inUtc: '08:05',
  nextDayArrival: false,
  totalTime: '01:10',
  aircraftType: 'C650',
  aircraftReg: 'XX-AAA',
  pilotFunction: 'FO',
  isSimulator: false,
};

describe('ExportMenu', () => {
  it('renders the profile picker with every output adapter', () => {
    render(<ExportMenu legs={[flight]} sourceFileName="test.pdf" />);
    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    // At least the LogTen, ForeFlight, MccPilotLog, AAFelog, Safelog,
    // Generic, JSON profiles must be there.
    expect(select.querySelectorAll('option').length).toBeGreaterThanOrEqual(7);
  });

  it('opens the column-mapper modal on Customize click', async () => {
    render(<ExportMenu legs={[flight]} sourceFileName="test.pdf" />);
    await userEvent.click(screen.getByRole('button', { name: /Customize columns/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('disables the download button when there are no legs', () => {
    render(<ExportMenu legs={[]} sourceFileName="test.pdf" />);
    const dl = screen.getByRole('button', { name: /Download/i });
    expect(dl).toBeDisabled();
  });

  it('changing the profile updates the download button label', async () => {
    render(<ExportMenu legs={[flight]} sourceFileName="test.pdf" />);
    const select = screen.getByRole('combobox');
    await userEvent.selectOptions(select, 'json');
    expect(screen.getByRole('button', { name: /Download JSON/i })).toBeInTheDocument();
  });

  it('saving in the modal closes it and persists to localStorage', async () => {
    render(<ExportMenu legs={[flight]} sourceFileName="test.pdf" />);
    await userEvent.click(screen.getByRole('button', { name: /Customize columns/i }));
    // Rename first column header.
    const firstHeaderInput = screen.getAllByRole('textbox')[0]! as HTMLInputElement;
    await userEvent.tripleClick(firstHeaderInput);
    await userEvent.keyboard('XYZ');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    // Persisted under the active adapter id (csv-logten is first).
    const raw = window.localStorage.getItem('logbook-mapping/csv-logten');
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).overrides.date.header).toBe('XYZ');
  });

  it('triggers a Blob download when the user clicks Download', async () => {
    // jsdom doesn't have URL.createObjectURL; mock it.
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fake');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    render(<ExportMenu legs={[flight]} sourceFileName="test.pdf" />);
    await userEvent.click(screen.getByRole('button', { name: /Download/i }));
    expect(createSpy).toHaveBeenCalledOnce();
    expect(revokeSpy).toHaveBeenCalledOnce();
    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it('uses navigator.share on iOS Capacitor instead of the broken anchor flow', async () => {
    // iOS WKWebView ignores anchor[download]; the Capacitor build must hand
    // the blob to the native share sheet via navigator.share({ files }).
    const capacitorStub = { isNativePlatform: () => true };
    (window as unknown as { Capacitor: typeof capacitorStub }).Capacitor = capacitorStub;
    const canShare = vi.fn().mockReturnValue(true);
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { canShare, share });
    const createSpy = vi.spyOn(URL, 'createObjectURL');

    try {
      render(<ExportMenu legs={[flight]} sourceFileName="test.pdf" />);
      await userEvent.click(screen.getByRole('button', { name: /Download/i }));
      expect(share).toHaveBeenCalledOnce();
      const [arg] = share.mock.calls[0]!;
      expect(arg.title).toBe('test.csv');
      expect(arg.files[0]).toBeInstanceOf(File);
      expect(arg.files[0].name).toBe('test.csv');
      // The browser fallback must NOT run when the share sheet handled it.
      expect(createSpy).not.toHaveBeenCalled();
    } finally {
      delete (window as unknown as { Capacitor?: unknown }).Capacitor;
      delete (navigator as unknown as { canShare?: unknown }).canShare;
      delete (navigator as unknown as { share?: unknown }).share;
      createSpy.mockRestore();
    }
  });
});
