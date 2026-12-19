"use client";

import { useState, useRef } from "react";

import {
  Layers,
  Plus,
  Info,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import Textarea from "@/components/ui/form/Textarea";

export default function WorkspaceForm({
  onSubmit,
  onCancel,
  onSubmittingChange,
}) {
  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  // Handle input changes.

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setSubmitError("");
  }

  // Validate workspace information.

  function validate() {
    const newErrors = {};

    const name = form.name.trim();
    const description = form.description.trim();

    if (!name) {
      newErrors.name = "Workspace name is required.";
    } else if (name.length < 3) {
      newErrors.name =
        "Workspace name must contain at least 3 characters.";
    } else if (name.length > 60) {
      newErrors.name =
        "Workspace name cannot exceed 60 characters.";
    }

    if (description.length > 300) {
      newErrors.description =
        "Description cannot exceed 300 characters.";
    }

    return newErrors;
  }

  // Submit workspace information.

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) return;

    const validationErrors = validate();

    setErrors(validationErrors);
    setSubmitError("");

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    onSubmittingChange?.(true);

    try {
      await onSubmit({
        name: form.name.trim(),
        description: form.description.trim(),
      });
    } catch (error) {
      setSubmitError(
        error.message ||
          "Unable to create workspace. Please try again."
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
      {/* Workspace Name */}

      <Input
        label="Workspace name"
        name="name"
        icon={Layers}
        placeholder="e.g. Software Engineering Team"
        value={form.name}
        onChange={handleChange}
        error={errors.name}
        maxLength={60}
        disabled={isSubmitting}
        required
      />

      {/* Workspace Description */}

      <div>
        <Textarea
          label="Description"
          name="description"
          placeholder="Describe the purpose of your workspace..."
          value={form.description}
          onChange={handleChange}
          error={errors.description}
          rows={4}
          maxLength={300}
          disabled={isSubmitting}
        />

        <p className="mt-2 text-right text-xs text-muted">
          {form.description.length} / 300
        </p>
      </div>

      {/* Workspace Information */}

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
            Workspace ownership
          </p>

          <p className="mt-1 text-sm">
            You will become the workspace owner.
            An invitation code will be generated
            automatically for your team members.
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
            Unable to create workspace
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
          icon={Plus}
          loading={isSubmitting}
          loadingText="Creating workspace..."
        >
          Create Workspace
        </Button>
      </div>
    </form>
  );
}