import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Logbook PDF Converter',
  description:
    'Convert pilot flight-hour PDFs into CSV/JSON for logbook apps. Fully client-side — your PDFs never leave your browser.',
  applicationName: 'Logbook PDF Converter',
};

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
