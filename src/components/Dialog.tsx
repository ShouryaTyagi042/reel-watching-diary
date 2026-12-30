"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A modal, on the browser's own `<dialog>`: focus trapping, Escape, inertness of
 * the page behind and focus returning to the opener all come with it.
 */
export function Dialog({ open, onClose, label, className = "", children }: {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={className}
      onClose={onClose}
      // The backdrop belongs to the dialog element, so a press on it lands here.
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && children}
    </dialog>
  );
}
