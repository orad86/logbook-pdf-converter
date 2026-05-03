'use client';

import { APP_VERSION } from '@/lib/version';

interface Props {
  onOpenLegal: (doc: 'terms' | 'privacy') => void;
}

export default function Footer({ onOpenLegal }: Props) {
  return (
    <footer className="mt-8 pt-4 border-t border-slate-800 text-[11px] opacity-60 flex items-center justify-between gap-2 flex-wrap">
      <span className="tabular-nums">v{APP_VERSION}</span>
      <span className="flex items-center gap-2">
        <a
          href="https://github.com/orad86/logbook-pdf-converter"
          target="_blank"
          rel="noreferrer"
          className="hover:text-sky-300 hover:underline"
        >
          Source
        </a>
        <span aria-hidden>·</span>
        <button
          type="button"
          onClick={() => onOpenLegal('terms')}
          className="hover:text-sky-300 hover:underline"
        >
          Terms
        </button>
        <span aria-hidden>·</span>
        <button
          type="button"
          onClick={() => onOpenLegal('privacy')}
          className="hover:text-sky-300 hover:underline"
        >
          Privacy
        </button>
      </span>
    </footer>
  );
}
