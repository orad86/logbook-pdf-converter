/** @vitest-environment jsdom */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ColumnMapperModal from './ColumnMapperModal';
import { csvLogten } from '@/lib/export/csv-logten';
import { defaultMappingFor } from '@/lib/export/custom-mapping';

function setup(overrides?: { mapping?: ReturnType<typeof defaultMappingFor> }) {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  const onResetToDefaults = vi.fn();
  const mapping = overrides?.mapping ?? defaultMappingFor(csvLogten);
  render(
    <ColumnMapperModal
      adapter={csvLogten}
      mapping={mapping}
      onSave={onSave}
      onCancel={onCancel}
      onResetToDefaults={onResetToDefaults}
    />,
  );
  return { onSave, onCancel, onResetToDefaults };
}

describe('ColumnMapperModal', () => {
  it('renders with the adapter label in the title', () => {
    setup();
    expect(screen.getByRole('dialog', { name: /Customize columns/i })).toBeInTheDocument();
  });

  it('Cancel calls onCancel without saving', async () => {
    const { onCancel, onSave } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('header rename + Save flows the new mapping to onSave', async () => {
    const { onSave } = setup();
    const inputs = screen.getAllByRole('textbox');
    const dateInput = inputs[0]! as HTMLInputElement;
    await userEvent.tripleClick(dateInput); // select all in the field
    await userEvent.keyboard('FlightDate');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledOnce();
    const arg = onSave.mock.calls[0]![0]!;
    expect(arg.overrides.date.header).toBe('FlightDate');
  });

  it('changing the date format flows through to draft.options', async () => {
    const { onSave } = setup();
    await userEvent.selectOptions(screen.getByLabelText(/Date format/i), 'us');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave.mock.calls[0]![0]!.options.dateFormat).toBe('us');
  });

  it('Escape key triggers onCancel', async () => {
    const { onCancel } = setup();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });

  it('Reset to defaults calls onResetToDefaults', async () => {
    const { onResetToDefaults } = setup();
    await userEvent.click(screen.getByRole('button', { name: /Reset to defaults/i }));
    expect(onResetToDefaults).toHaveBeenCalledOnce();
  });
});
