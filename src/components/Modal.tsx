'use client';

import type { ReactNode } from 'react';
import { IconButton, IconClose, cn } from './ui';
import { useModalA11y } from './useModalA11y';

interface Props {
  /** Accessible name for the dialog. Rendered as the visible heading. */
  title: string;
  /** Called on Esc, on the close button, and (unless `staticBackdrop`) on scrim click. */
  onClose: () => void;
  /** Stable id for the heading, wired to aria-labelledby. */
  titleId: string;
  children: ReactNode;
  /** Pinned below the scrollable body. */
  footer?: ReactNode;
  /** Hides the header close button — for a modal the user must acknowledge. */
  hideClose?: boolean;
  /** Suppresses close-on-scrim-click. */
  staticBackdrop?: boolean;
  /**
   * Names the scroll container and makes it tabbable. Pass this when the body
   * is long-form content with nothing focusable in it — axe's
   * `scrollable-region-focusable` rule (serious) fails a scrollable region a
   * keyboard user cannot reach, and the element that scrolls has to be the
   * element that takes focus. Bodies made of form controls do not need it.
   */
  bodyLabel?: string;
  className?: string;
}

/**
 * The one scrim + panel implementation. Previously this markup was
 * copy-pasted across DisclaimerModal, LegalModal and ColumnMapperModal, which
 * is how they drifted into three different close-button treatments and two
 * different scroll behaviours.
 *
 * Layout is header / scrollable body / optional footer, with the header and
 * footer pinned — ColumnMapperModal used to scroll its own Save button off
 * the bottom of the viewport on a short screen.
 *
 * Focus trapping, Esc, and focus restore come from {@link useModalA11y}; that
 * is also why this lives here and not in components/ui, which may not import
 * application code.
 */
export default function Modal({
  title,
  onClose,
  titleId,
  children,
  footer,
  hideClose = false,
  staticBackdrop = false,
  bodyLabel,
  className,
}: Props) {
  const dialogRef = useModalA11y(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={staticBackdrop ? undefined : onClose}
      role="presentation"
    >
      {/* The scrim is a sibling of the panel, not its parent, and it is the
          only thing that animates. Opacity on an ancestor composites its
          children too: with the fade on the wrapper, dialog text spent the
          whole 200ms at partial opacity and axe — which samples as soon as
          the dialog is visible — measured --ink-2 on --paper-sunk at ~82%
          as 4.08:1 and failed the AA gate on iPhone 14. Fully opaque the
          same pair is fine. The panel therefore appears at full contrast
          immediately and the scrim fades behind it. */}
      <div aria-hidden className="absolute inset-0 animate-fade bg-paper-overlay" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-md',
          'border border-rule bg-paper-raised shadow-lg',
          className,
        )}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-rule pl-5 pr-2 py-2">
          <h2 id={titleId} className="font-display text-base font-semibold text-ink">
            {title}
          </h2>
          {hideClose ? null : (
            <IconButton label="Close" icon={<IconClose className="size-4" />} onClick={onClose} />
          )}
        </header>

        <div
          className="min-h-0 flex-1 overflow-y-auto"
          {...(bodyLabel ? { tabIndex: 0, role: 'region', 'aria-label': bodyLabel } : {})}
        >
          {children}
        </div>

        {footer ? (
          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-rule px-4 py-3">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
