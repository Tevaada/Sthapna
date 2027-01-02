
"use client";

import { useEffect } from "react";

import {
  CircleCheck,
  CircleX,
  TriangleAlert,
  Info,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";

const toastVariants = {
  success: {
    icon: CircleCheck,
    iconClass: "text-success bg-success-soft",
    borderClass: "border-l-success",
  },

  error: {
    icon: CircleX,
    iconClass: "text-danger bg-danger-soft",
    borderClass: "border-l-danger",
  },

  warning: {
    icon: TriangleAlert,
    iconClass: "text-warning bg-warning-soft",
    borderClass: "border-l-warning",
  },

  info: {
    icon: Info,
    iconClass: "text-info bg-info-soft",
    borderClass: "border-l-info",
  },
};

export default function Toast({
  id,
  type = "info",
  title,
  description,
  duration = 5000,
  onDismiss,
}) {
  const variant = toastVariants[type] ?? toastVariants.info;
  const Icon = variant.icon;

  useEffect(() => {
    if (duration <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      onDismiss(id);
    }, duration);

    return () => clearTimeout(timer);
  }, [id, duration, onDismiss]);

  return (
    <div
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3",
        "rounded-lg border border-border border-l-4",
        "bg-surface p-4 shadow-lg",
        variant.borderClass
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center",
          "justify-center rounded-full",
          variant.iconClass
        )}
      >
        <Icon size={19} aria-hidden="true" />
      </div>

      <div
        role={type === "error" ? "alert" : "status"}
        className="min-w-0 flex-1"
      >
        <p className="wrap-break-word text-sm font-semibold text-foreground">
          {title}
        </p>

        {description && (
          <p className="mt-1 wrap-break-word text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
        className={cn(
          "shrink-0 rounded-md p-1.5 text-muted",
          "transition-colors hover:bg-neutral-soft",
          "hover:text-foreground",
          "focus-visible:outline-2",
          "focus-visible:outline-primary"
        )}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
