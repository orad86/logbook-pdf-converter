import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Support — Logbook PDF Converter',
  description:
    'Get help with Logbook PDF Converter: common questions, parser issue reports, and how to reach the maintainer.',
};

const SUPPORT_EMAIL = 'orad@aero-logic.org';
const ISSUES_URL = 'https://github.com/orad86/logbook-pdf-converter/issues';

interface Faq {
  question: string;
  answer: React.ReactNode;
}

const faqs: Faq[] = [
  {
    question: 'Is my flight data uploaded anywhere?',
    answer: (
      <>
        No. The entire conversion runs in your browser. There is no server route, no analytics,
        no telemetry. See the <Link href="/" className="underline">Privacy Notice</Link> on the
        home page or read it in the project repository.
      </>
    ),
  },
  {
    question: 'Which PDF formats are supported?',
    answer: (
      <>
        The bundled parser is source-agnostic — it works against any tabular PDF whose rows
        contain a date, two airport codes, two clock times (out/in), and at least one duration.
        It has been tested against a range of operator-issued reports. If yours doesn&rsquo;t parse,
        file an issue with a redacted sample.
      </>
    ),
  },
  {
    question: 'Which logbook apps can I export to?',
    answer: (
      <>
        Built-in profiles: LogTen Pro, ForeFlight, MccPilotLog, AAFelog, Safelog, and a generic
        CSV. JSON export is also available. You can rename headers, reorder columns, hide
        columns, and change date / time format via &ldquo;Customize columns…&rdquo;.
      </>
    ),
  },
  {
    question: 'My PDF didn&rsquo;t parse — what now?',
    answer: (
      <>
        Open an issue on GitHub with a description of the source PDF (operator, period covered,
        any unusual layout). If you can share a redacted sample (pilot / crew names removed, real
        registrations replaced with placeholders), attach it. The debug pane (&middot;
        <code className="rounded-xs bg-paper-sunk px-1 py-0.5 font-mono text-xs">?debug=1</code> on the URL) has
        a &ldquo;Copy diagnostics&rdquo; button — paste its output into the issue, that&rsquo;s the
        easiest way to help the maintainer reproduce.
      </>
    ),
  },
  {
    question: 'Does the iOS app work offline?',
    answer: (
      <>
        Yes. Once installed (either via the App Store or via &ldquo;Add to Home Screen&rdquo; in
        Safari), the app shell is cached by a service worker. You can convert PDFs on a plane
        with no network.
      </>
    ),
  },
  {
    question: 'How do I report a security issue?',
    answer: (
      <>
        Please email{' '}
        <a className="text-nav underline underline-offset-2 hover:text-accent-text" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>{' '}
        directly rather than opening a public issue. The app is fully client-side so the attack
        surface is small, but responsible disclosure is appreciated.
      </>
    ),
  },
];

/**
 * Static support page. Required so the App Store Connect "Support URL"
 * field resolves to a real page — Apple's review guidelines require
 * one. Build-time only; no client JS.
 */
export default function SupportPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-3xl space-y-10 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
      <header className="space-y-2">
        <p className="plate-label">Support</p>
        <h1 className="font-display text-2xl font-semibold leading-tight text-ink">Logbook PDF Converter</h1>
        <p className="text-sm text-ink-2">
          Need help converting a PDF, or running into a parser miss? You&rsquo;re in the right place.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">Get in touch</h2>
        <ul className="space-y-2 text-sm text-ink-2">
          <li>
            <span className="text-ink-3">Email&nbsp;</span>
            <a className="text-nav underline underline-offset-2 hover:text-accent-text" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </li>
          <li>
            <span className="text-ink-3">GitHub Issues&nbsp;</span>
            <a className="text-nav underline underline-offset-2 hover:text-accent-text" href={ISSUES_URL} target="_blank" rel="noreferrer">
              {ISSUES_URL}
            </a>
          </li>
        </ul>
        <p className="text-xs text-ink-2">
          When reporting a parser miss, please redact pilot / crew names and replace real
          aircraft registrations with placeholders before sharing a PDF.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-ink">Frequently asked questions</h2>
        <ul className="space-y-4">
          {faqs.map((faq) => (
            <li key={faq.question} className="space-y-1">
              <h3 className="font-display text-sm font-semibold text-ink">{faq.question}</h3>
              <p className="text-sm text-ink-2">{faq.answer}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="flex justify-between border-t border-rule pt-4 text-xs text-ink-2">
        <Link className="text-nav underline underline-offset-2 hover:text-accent-text" href="/">
          Return to the converter
        </Link>
        <span>© 2026 Aero Logic</span>
      </footer>
    </main>
  );
}
