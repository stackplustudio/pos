"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ModalSurfaceProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  dismissible?: boolean;
  describedBy?: string;
}

export function ModalSurface({ title, onClose, children, className = "", dismissible = true, describedBy }: ModalSurfaceProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      dialog?.close();
      returnFocus.current?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      aria-describedby={describedBy}
      className={`modal-surface ${className}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && dismissible) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
      onClick={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
