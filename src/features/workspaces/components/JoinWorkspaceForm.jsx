"use client";

import { useState, useRef } from "react";

import {
  KeyRound,
  LogIn,
  Info,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";

export default function JoinWorkspaceForm({
  onSubmit,
  onCancel,
  onSubmittingChange,
}) {
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  // Handle invitation code changes.

  function handleChange(event) {
    setInviteCode(event.target.value.toUpperCase());

    setError("");
    setSubmitError("");
  }

  // Submit invitation code.

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) return;

    const normalizedCode = inviteCode.trim().toUpperCase();

    setError("");
    setSubmitError("");

    if (!normalizedCode) {
      setError("Invitation code is required.");
      return;
    }

    if (!/^[A-Z0-9]{7,8}$/.test(normalizedCode)) {
      setError("Please enter a valid invitation code.");
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    onSubmittingChange?.(true);

    try {
      await onSubmit(normalizedCode);
    } catch (error) {
      setSubmitError(
        error.message ||
          "Unable to join workspace. Please try again."
      );
    } finally {
      submittingRef.current = false;

      setIsSubmitting(false);
      onSubmittingChange?.(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-6"
    >
      {/* Invitation Code */}

      <Input
        label="Invitation code"
        name="inviteCode"
        icon={KeyRound}
        placeholder="e.g. A7K9M2XP"
        value={inviteCode}
        onChange={handleChange}
        error={error}
        autoComplete="off"
        spellCheck={false}
        disabled={isSubmitting}
        required
      />

      {/* Information */}

      <div
        className="
          flex items-start gap-3
          rounded-lg border border-info/20
          bg-info-soft p-4 text-info
        "
      >
        <Info
          size={20}
          className="mt-0.5 shrink-0"
          aria-hidden="true"
        />

        <div>
          <p className="text-sm font-semibold">
            Joining a workspace
          </p>

          <p className="mt-1 text-sm">
            Ask your workspace owner for an invitation
            code. Once you join, you will become a
            workspace member.
          </p>
        </div>
      </div>

      {/* Submission Error */}

      {submitError && (
        <div
          role="alert"
          className="
            rounded-lg border border-danger/20
            bg-danger-soft p-4 text-sm text-danger
          "
        >
          <p className="font-semibold">
            Unable to join workspace
          </p>

          <p className="mt-1">
            {submitError}
          </p>
        </div>
      )}

      {/* Form Actions */}

      <div
        className="
          flex flex-col-reverse gap-3
          border-t border-border pt-5
          sm:flex-row sm:justify-end
        "
      >
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          icon={LogIn}
          loading={isSubmitting}
          loadingText="Joining workspace..."
        >
          Join Workspace
        </Button>
      </div>
    </form>
  );
}