"use client";

import {
  useEffect,
  useId,
  useRef,
} from "react";

import { X } from "lucide-react";

import { cn } from "@/lib/utils";

const modalSizes = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
};

export default function Modal({
  open = false,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnBackdrop = true,
  showCloseButton = true,
  dismissalLocked = false,
  className = "",
}) {
  const dialogRef = useRef(null);

  const titleId = useId();

  const descriptionId = useId();

  // Synchronize React state with
  // the native HTML dialog.

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  // Native dialog cancellation must be prevented before the browser closes it.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function handleCancel(event) {
      event.preventDefault();
      if (!dismissalLocked) onClose?.();
    }

    function handleNativeClose() {
      if (open && dismissalLocked && !dialog.open) {
        dialog.showModal();
      }
    }

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleNativeClose);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleNativeClose);
    };
  }, [open, dismissalLocked, onClose]);

  // Handle backdrop interaction.

  function handleBackdropClick(event) {
    if (
      closeOnBackdrop &&
      !dismissalLocked &&
      event.target === event.currentTarget
    ) {
      onClose?.();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      closedby={dismissalLocked ? "none" : undefined}
      onClick={handleBackdropClick}
      aria-labelledby={
        title ? titleId : undefined
      }
      aria-label={
        title ? undefined : "Dialog"
      }
      aria-describedby={
        description
          ? descriptionId
          : undefined
      }
      className={cn(
        "fixed inset-0 m-auto",
        "w-[calc(100%_-_2rem)]",
        "max-h-[calc(100dvh_-_2rem)]",
        "overflow-y-auto rounded-xl",
        "border border-border",
        "bg-surface p-0 text-foreground",
        "shadow-lg",
        "backdrop:bg-black/50",
        modalSizes[size] ?? modalSizes.md,
        className
      )}
    >
      <div>

        {/* Modal Header */}

        <header className="flex items-start justify-between gap-4 border-b border-border p-card">

          <div className="min-w-0">

            {title && (
              <h2
                id={titleId}
                className="text-xl font-semibold"
              >
                {title}
              </h2>
            )}

            {description && (
              <p
                id={descriptionId}
                className="mt-1 text-sm text-muted"
              >
                {description}
              </p>
            )}

          </div>

          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              disabled={dismissalLocked}
              aria-label="Close dialog"
              className="shrink-0 rounded-md p-2 text-muted transition-colors hover:bg-neutral-soft hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X
                size={20}
                aria-hidden="true"
              />
            </button>
          )}

        </header>

        {/* Modal Content */}

        <div className="p-card">
          {children}
        </div>

        {/* Modal Footer */}

        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-border p-card">
            {footer}
          </footer>
        )}

      </div>
    </dialog>
  );
}
