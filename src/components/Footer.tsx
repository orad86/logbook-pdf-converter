'use client';

import { APP_VERSION } from '@/lib/version';
import { cn } from './ui';

interface Props {
  onOpenLegal: (doc: 'terms' | 'privacy') => void;
  /** Layout only — HomePage passes `mt-auto` to pin this to the bottom. */
  className?: string;
}

const LINK = 'rounded-xs text-ink-2 transition-colors hover:text-accent-text hover:underline';

export default function Footer({ onOpenLegal, className }: Props) {
  return (
    <footer
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 text-xs',
        className,
      )}
    >
      <span className="font-mono text-2xs tabular-nums text-ink-3">v{APP_VERSION}</span>
      <nav className="flex items-center gap-3">
        <button type="button" onClick={() => onOpenLegal('terms')} className={LINK}>
          Terms
        </button>
        <span aria-hidden className="text-rule-strong">
          ·
        </span>
        <button type="button" onClick={() => onOpenLegal('privacy')} className={LINK}>
          Privacy
        </button>
        <span aria-hidden className="text-rule-strong">
          ·
        </span>
        {/* /support exists as a page (it is the App Store "Support URL") but
            had no route into it from the app until now. */}
        <a href="/support/" className={LINK}>
          Support
        </a>
      </nav>
    </footer>
  );
}
