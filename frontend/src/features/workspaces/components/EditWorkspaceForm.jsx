"use client";

import { useState, useRef } from "react";
import { Layers, Save } from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import Textarea from "@/components/ui/form/Textarea";

export default function EditWorkspaceForm({
  workspace,
  onSubmit,
  onCancel,
  onSubmittingChange,
}) {
  const [formData, setFormData] = useState({
    name: workspace.name || "",
    description: workspace.description || "",
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const hasChanges =
    formData.name.trim() !== workspace.name ||
    formData.description.trim() !==
      (workspace.description || "");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setSubmitError("");
  }

  function validateForm() {
    const newErrors = {};

    const name = formData.name.trim();
    const description = formData.description.trim();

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

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current || !hasChanges) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setSubmitError("");

    onSubmittingChange?.(true);

    try {
      await onSubmit({
        name: formData.name.trim(),
        description: formData.description.trim(),
      });
    } catch (error) {
      setSubmitError(
        error.message ||
          "Unable to update workspace. Please try again."
      );
    } finally {
      submittingRef.current = false;

      setIsSubmitting(false);
      onSubmittingChange?.(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Workspace Name */}

      <Input
        label="Workspace Name"
        name="name"
        icon={Layers}
        placeholder="Enter workspace name"
        value={formData.name}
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
          placeholder="Describe the purpose of your workspace"
          value={formData.description}
          onChange={handleChange}
          error={errors.description}
          rows={4}
          maxLength={300}
          disabled={isSubmitting}
        />

        <p className="mt-2 text-right text-xs text-muted">
          {formData.description.length}/300 characters
        </p>
      </div>

      {/* Submission Error */}

      {submitError && (
        <div
          role="alert"
          className="
            rounded-lg border border-danger/20
            bg-danger-soft p-3 text-sm text-danger
          "
        >
          {submitError}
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
          icon={Save}
          loading={isSubmitting}
          loadingText="Saving..."
          disabled={!hasChanges || isSubmitting}
        >
          Save Changes
        </Button>
      </div>

    </form>
  );
}