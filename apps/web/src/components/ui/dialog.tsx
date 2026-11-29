"use client";

import * as React from "react";
import { useId } from "react";
import { X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ModalSurface } from "@/components/ui/modal-surface";

type DialogSize = "sm" | "md" | "lg" | "xl";

const sizeClasses: Record<DialogSize, string> = {
  sm: "max-w-[400px]",
  md: "max-w-[520px]",
  lg: "max-w-[720px]",
  xl: "max-w-[900px]",
};

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: DialogSize;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  dismissible?: boolean;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  size = "md",
  children,
  footer,
  className,
  dismissible = true,
}: DialogProps) {
  const titleId = useId();
  const descId = useId();

  if (!open) return null;

  return (
    <ModalSurface title={title} onClose={onClose} dismissible={dismissible} describedBy={description ? descId : undefined}>
      <div
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={cn(
          "flex max-h-[90dvh] w-full flex-col rounded-t-2xl border border-brand-line bg-brand-surface shadow-lg sm:rounded-xl",
          sizeClasses[size],
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-lg font-semibold leading-tight text-brand-ink-dark sm:text-xl"
            >
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-xs text-brand-ink-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={!dismissible}
            aria-label="Tutup dialog"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-brand-ink-muted transition-colors hover:bg-brand-surface-alt hover:text-brand-ink-dark focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-brand-line bg-brand-surface px-5 py-4 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </ModalSurface>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  isLoading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  variant = "danger",
  isLoading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      dismissible={!isLoading}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading} data-autofocus>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? "Memproses..." : confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        {variant === "danger" && (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger">
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
        )}
        <p className="text-sm leading-relaxed text-brand-ink">{description}</p>
      </div>
    </Dialog>
  );
}
