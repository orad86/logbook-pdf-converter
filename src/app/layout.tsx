import type { Metadata, Viewport } from 'next';
import './globals.css';
import RegisterSW from './register-sw';

export const metadata: Metadata = {
  title: 'Logbook PDF Converter',
  description:
    'Convert pilot flight-hour PDFs into CSV/JSON for logbook apps. Fully client-side — your PDFs never leave your browser.',
  applicationName: 'Logbook PDF Converter',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Logbook PDF',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-180.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#0ea5e9',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
