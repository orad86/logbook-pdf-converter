'use client';

import { renderMarkdown } from '@/lib/render-markdown';
import { useModalA11y } from './useModalA11y';

interface Props {
  title: string;
  body: string;
  onClose: () => void;
}

export default function LegalModal({ title, body, onClose }: Props) {
  const dialogRef = useModalA11y(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-title"
        className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <h2 id="legal-title" className="text-base font-medium">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-200"
            aria-label="Close"
          >
            ×
          </button>
        </header>
        <div
          className="flex-1 overflow-y-auto px-5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          tabIndex={0}
          role="region"
          aria-label={title}
        >
          {renderMarkdown(body)}
        </div>
      </div>
    </div>
  );
}
