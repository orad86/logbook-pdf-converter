/** @vitest-environment jsdom */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FlightPreviewTable from './FlightPreviewTable';
import type { FlightLeg } from '@/types/flight';

const baseLeg: FlightLeg = {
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

const sim: FlightLeg = { ...baseLeg, isSimulator: true, from: 'SIM', to: 'SIM' };

describe('FlightPreviewTable', () => {
  it('renders one row per leg + a header', () => {
    render(
      <FlightPreviewTable
        legs={[baseLeg, sim]}
        selected={new Set([0])}
        onToggle={() => {}}
        onToggleAll={() => {}}
      />,
    );
    // Header row + 2 data rows
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('shows arrival date when nextDayArrival', () => {
    const overnight: FlightLeg = { ...baseLeg, nextDayArrival: true };
    render(
      <FlightPreviewTable legs={[overnight]} selected={new Set([0])} onToggle={() => {}} onToggleAll={() => {}} />,
    );
    expect(screen.getByText(/2026-01-06/)).toBeInTheDocument();
  });

  it('does not show arrival date when same-day', () => {
    render(
      <FlightPreviewTable legs={[baseLeg]} selected={new Set([0])} onToggle={() => {}} onToggleAll={() => {}} />,
    );
    expect(screen.queryByText(/2026-01-06/)).toBeNull();
  });

  it('marks sim rows in the Sim column', () => {
    render(
      <FlightPreviewTable legs={[baseLeg, sim]} selected={new Set([0])} onToggle={() => {}} onToggleAll={() => {}} />,
    );
    expect(screen.getByText('sim')).toBeInTheDocument();
  });

  it('toggles a row checkbox via onToggle', async () => {
    const onToggle = vi.fn();
    render(
      <FlightPreviewTable legs={[baseLeg]} selected={new Set([0])} onToggle={onToggle} onToggleAll={() => {}} />,
    );
    const rowCheckbox = screen.getAllByRole('checkbox')[1]!; // [0] is the select-all
    await userEvent.click(rowCheckbox);
    expect(onToggle).toHaveBeenCalledWith(0);
  });

  it('select-all is indeterminate when partial selection', () => {
    const { container } = render(
      <FlightPreviewTable
        legs={[baseLeg, sim]}
        selected={new Set([0])}
        onToggle={() => {}}
        onToggleAll={() => {}}
      />,
    );
    const all = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(all[0]!.indeterminate).toBe(true);
  });

  it('select-all toggles every row', async () => {
    const onToggleAll = vi.fn();
    render(
      <FlightPreviewTable
        legs={[baseLeg, sim]}
        selected={new Set()}
        onToggle={() => {}}
        onToggleAll={onToggleAll}
      />,
    );
    const selectAll = screen.getAllByRole('checkbox')[0]!;
    await userEvent.click(selectAll);
    expect(onToggleAll).toHaveBeenCalledWith(true);
  });
});
