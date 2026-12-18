
"use client";

import { useState, useRef } from "react";
import { Folder, Plus, Save } from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import Textarea from "@/components/ui/form/Textarea";

export default function ProjectForm({
  mode = "create",
  initialValues = {},
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    name: initialValues.name ?? "",
    description: initialValues.description ?? "",
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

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

  function validate() {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Project name is required.";
    } else if (form.name.trim().length < 3) {
      newErrors.name =
        "Project name must contain at least 3 characters.";
    }

    if (form.description.length > 200) {
      newErrors.description =
        "Description cannot exceed 200 characters.";
    }

    return newErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    const validationErrors = validate();

    setErrors(validationErrors);
    setSubmitError("");

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit?.({
        name: form.name.trim(),
        description: form.description.trim(),
      });

    } catch (error) {
      setSubmitError(
        error.message ||
        "Unable to save the project. Please try again."
      );

    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-5"
    >
      <Input
        label="Project Name"
        name="name"
        icon={Folder}
        placeholder="Enter project name"
        value={form.name}
        onChange={handleChange}
        error={errors.name}
        disabled={isSubmitting}
        required
      />

      <Textarea
        label="Description"
        name="description"
        placeholder="Describe your project"
        value={form.description}
        onChange={handleChange}
        error={errors.description}
        helperText={`${form.description.length}/200 characters`}
        maxLength={200}
        rows={4}
        disabled={isSubmitting}
      />

      {submitError && (
        <div
          role="alert"
          className="
            rounded-lg border border-danger/20
            bg-danger-soft p-4 text-sm text-danger
          "
        >
          <p className="font-semibold">
            Unable to save project
          </p>

          <p className="mt-1">
            {submitError}
          </p>
        </div>
      )}

      <div
        className="
          flex flex-col gap-3 border-t border-border pt-5
          sm:flex-row sm:justify-end
        "
      >
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
        )}

        <Button
          type="submit"
          icon={isEdit ? Save : Plus}
          loading={isSubmitting}
          loadingText={
            isEdit ? "Saving..." : "Creating..."
          }
          disabled={isSubmitting}
          className="w-full sm:w-auto"
        >
          {isEdit ? "Save Changes" : "Create Project"}
        </Button>
      </div>
    </form>
  );
}
