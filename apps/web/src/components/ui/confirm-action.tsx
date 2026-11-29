"use client";

import { useState, type ComponentProps } from "react";
import { ConfirmDialog } from "@/components/ui/dialog";

interface ConfirmActionProps extends Omit<ComponentProps<"button">, "onClick" | "onConfirm"> {
  confirmTitle: string;
  description: string;
  confirmLabel: string;
  confirmVariant?: "danger" | "primary";
  onConfirm: () => Promise<void>;
}

export function ConfirmAction({
  confirmTitle, description, confirmLabel, confirmVariant = "danger", onConfirm,
  children, disabled, type = "button", ...props
}: ConfirmActionProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const handleConfirm = async () => {
    if (pending) return;
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button {...props} type={type} disabled={disabled || pending} onClick={() => setOpen(true)}>
        {children}
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={handleConfirm}
        title={confirmTitle}
        description={description}
        confirmLabel={confirmLabel}
        variant={confirmVariant}
        isLoading={pending}
      />
    </>
  );
}
