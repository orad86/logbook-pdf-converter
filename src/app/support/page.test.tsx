/** @vitest-environment jsdom */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SupportPage from './page';

/**
 * Static support page must render with the support email + GitHub
 * Issues link visible. The App Store Connect listing's Support URL
 * points at /support; if this regresses, App Review fails.
 */
describe('SupportPage', () => {
  it('renders the page heading and contact details', () => {
    render(<SupportPage />);
    expect(screen.getByRole('heading', { name: 'Logbook PDF Converter', level: 1 })).toBeInTheDocument();
    // The email and Issues URL each appear at least once (contact list +
    // potentially an FAQ body link), so we accept any number > 0.
    expect(screen.getAllByText(/orad@aero-logic\.org/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/github\.com\/orad86\/logbook-pdf-converter\/issues/).length).toBeGreaterThan(0);
  });

  it('shows a Frequently asked questions section with at least 4 entries', () => {
    render(<SupportPage />);
    expect(screen.getByRole('heading', { name: /Frequently asked questions/i })).toBeInTheDocument();
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.length).toBeGreaterThanOrEqual(4);
  });

  it('links back to the converter home page', () => {
    render(<SupportPage />);
    const home = screen.getByRole('link', { name: /Return to the converter/i });
    expect(home).toHaveAttribute('href', '/');
  });
});
