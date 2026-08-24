'use client';

import { useEffect, useRef } from 'react';

/**
 * Accessibility hook for modal dialogs.
 *
 * - Listens for Escape and calls onClose.
 * - Traps Tab inside the modal.
 * - Restores focus to whichever element was focused when the modal
 *   opened (typically the trigger button).
 *
 * Returns a ref to attach to the modal's root container.
 */
export function useModalA11y(onClose: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);

  // `onClose` is almost always an inline arrow at the call site, so its
  // identity changes on every parent render. Depending on it directly meant
  // the effect below tore down and rebuilt itself mid-modal: cleanup
  // restored focus to the element *behind* the dialog, then focusFirst()
  // yanked it to the first control — while the user was typing. Holding it
  // in a ref lets the focus effect run exactly once per open, which is what
  // it was always meant to do.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = (document.activeElement as HTMLElement | null) ?? null;

    function focusFirst() {
      const node = ref.current;
      if (!node) return;
      const focusable = node.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      focusable[0]?.focus();
    }
    focusFirst();

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const node = ref.current;
      if (!node) return;
      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
    // Deliberately empty: this effect owns focus for the lifetime of the
    // modal, and onClose is read through onCloseRef so it never re-runs.
  }, []);

  return ref;
}
