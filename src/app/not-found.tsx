import Link from 'next/link';
import { buttonClasses } from '@/components/ui';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="neatline max-w-md rounded-md bg-paper-raised px-8 py-10 text-center">
        <p className="plate-label">Error 404</p>
        <h1 className="mt-3 font-display text-2xl font-semibold text-ink">Off the plate</h1>
        <p className="mt-2 text-sm text-ink-2">
          That page isn&rsquo;t anywhere in this logbook. Head back and convert a PDF.
        </p>
        <Link href="/" className={buttonClasses('primary', 'md', 'mt-6')}>
          Return to the converter
        </Link>
      </div>
    </main>
  );
}
