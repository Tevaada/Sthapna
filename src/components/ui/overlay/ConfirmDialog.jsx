"use client";

import { useState, useRef } from "react";

import {
  TriangleAlert,
  Trash2,
  CircleHelp,
} from "lucide-react";

import Modal from "./Modal";

import Button from "@/components/ui/Button";

import { cn } from "@/lib/utils";

const dialogVariants = {
  danger: {
    icon: Trash2,
    iconClass: "bg-danger-soft text-danger",
    buttonVariant: "danger",
  },

  warning: {
    icon: TriangleAlert,
    iconClass: "bg-warning-soft text-warning",
    buttonVariant: "primary",
  },

  default: {
    icon: CircleHelp,
    iconClass: "bg-primary-soft text-primary",
    buttonVariant: "primary",
  },
};

export default function ConfirmDialog({
  open = false,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description = "Please confirm this action.",
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "default",
  confirmDisabled = false,
  getErrorMessage,
}) {
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const submittingRef = useRef(false);

  const config =
    dialogVariants[variant] ??
    dialogVariants.default;

  const Icon = config.icon;

  function handleClose() {
    if (submittingRef.current) return;

    setError("");

    onClose?.();
  }

  async function handleConfirm() {
    if (
      submittingRef.current ||
      confirmDisabled ||
      typeof onConfirm !== "function"
    ) {
      return;
    }

    submittingRef.current = true;

    setLoading(true);

    setError("");

    try {
      await onConfirm();

      onClose?.();
    } catch (error) {
      if (getErrorMessage) {
        setError(getErrorMessage(error));
      } else {
        console.error("Confirmation action failed:", error);
        setError("Unable to complete this action. Please try again.");
      }
    } finally {
      submittingRef.current = false;

      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      description={description}
      size="md"
      dismissalLocked={loading}
      showCloseButton={!loading}
      footer={
        <>
          <Button
            variant="outline"
            disabled={loading}
            onClick={handleClose}
            autoFocus
          >
            {cancelText}
          </Button>

          <Button
            variant={config.buttonVariant}
            loading={loading}
            loadingText="Processing..."
            disabled={
              confirmDisabled || typeof onConfirm !== "function"
            }
            onClick={handleConfirm}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="space-y-4">

        <div
          className={cn(
            "flex h-12 w-12 items-center",
            "justify-center rounded-full",
            config.iconClass
          )}
        >
          <Icon
            size={24}
            aria-hidden="true"
          />
        </div>

        {variant === "danger" && (
          <p className="text-sm font-medium text-danger">
            This action may be irreversible.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-md bg-danger-soft p-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

      </div>
    </Modal>
  );
}
