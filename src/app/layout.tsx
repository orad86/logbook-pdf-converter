import type { Metadata, Viewport } from 'next';
import { Fraunces, Assistant, Chivo_Mono } from 'next/font/google';
import './globals.css';
import { CSP_META } from '@/lib/csp';
import RegisterSW from './register-sw';

/**
 * Fonts are loaded HERE, in the host app, and never inside components/ui.
 * Primitives consume the resulting families indirectly through the
 * --type-display / --type-body / --type-mono tokens that
 * src/app/theme/logbook.css binds to these CSS variables. That indirection
 * is what keeps src/components/ui portable — see its boundary test.
 *
 * All three are self-hosted by next/font, so nothing is fetched from a
 * third-party origin at runtime and the "PDFs never leave your browser"
 * claim stays literally true of every request the page makes.
 */

// Display serif. Variable optical-size axis, so the page title and a card
// heading are separately optimised rather than one outline scaled.
//
// No `weight` here on purpose: next/font rejects `axes` alongside an
// explicit weight list, since naming weights pins the variable font to
// static instances. Omitting it loads the full variable range.
const fraunces = Fraunces({
  subsets: ['latin'],
  axes: ['SOFT', 'WONK', 'opsz'],
  variable: '--font-fraunces',
  display: 'swap',
});

// UI body face.
const assistant = Assistant({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-assistant',
  display: 'swap',
});

// Every numeral in the app: dates, clock times, block totals, the version
// string, table headers, plate labels.
const chivoMono = Chivo_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-chivo-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Logbook PDF Converter',
  description:
    'Convert pilot flight-hour PDFs into CSV/JSON for logbook apps. Fully client-side — your PDFs never leave your browser.',
  applicationName: 'Logbook PDF Converter',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Logbook PDF',
    statusBarStyle: 'default',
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
  themeColor: '#f5f1e7',
  width: 'device-width',
  initialScale: 1,
  // Required for the env(safe-area-inset-*) padding on <main> and the
  // update toast to resolve to anything but 0 in an installed PWA. Without
  // it the layout stops at the notch and the insets are silently zero.
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${assistant.variable} ${chivoMono.variable}`}
    >
      <head>
        {/* Production only: `next dev` needs eval for HMR, which this policy
            forbids. The hosted build gets the same policy as a real response
            header from vercel.json; this meta is what covers the Capacitor
            build, where the app is served from the bundle and there is no
            server to set one. */}
        {process.env.NODE_ENV === 'production' ? (
          <meta httpEquiv="Content-Security-Policy" content={CSP_META} />
        ) : null}
      </head>
      <body className="contour min-h-dvh bg-paper text-ink antialiased">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
