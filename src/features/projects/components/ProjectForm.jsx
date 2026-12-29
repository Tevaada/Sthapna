"use client";

import { useState, useRef } from "react";

import {
  Folder,
  Plus,
  Save,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import { DatePickerField } from "@/components/ui/form/DatePicker";
import Textarea from "@/components/ui/form/Textarea";

import {
  PROJECT_LIMITS,
} from "@/features/projects/constants/projectConstants";

import {
  validateProjectData,
} from "@/features/projects/utils/projectValidation";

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
    startDate: initialValues.startDate ?? "",
    dueDate: initialValues.dueDate ?? "",
  });

  const [errors, setErrors] = useState({});

  const [
    submitError,
    setSubmitError,
  ] = useState("");

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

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
      ...(name === "startDate"
        ? { dueDate: "" }
        : {}),
    }));

    setSubmitError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    const validation =
      validateProjectData(form);

    setErrors(validation.errors);
    setSubmitError("");

    if (!validation.isValid) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit?.(
        validation.values
      );
    } catch (error) {
      if (error.fieldErrors) {
        setErrors(error.fieldErrors);
      }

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
      {/* Project name */}

      <Input
        label="Project Name"
        name="name"
        icon={Folder}
        placeholder="Enter project name"
        value={form.name}
        onChange={handleChange}
        error={errors.name}
        maxLength={
          PROJECT_LIMITS.NAME_MAX_LENGTH
        }
        disabled={isSubmitting}
        required
      />

      {/* Description */}

      <Textarea
        label="Description"
        name="description"
        placeholder="Describe your project"
        value={form.description}
        onChange={handleChange}
        error={errors.description}
        helperText={`${form.description.length}/${PROJECT_LIMITS.DESCRIPTION_MAX_LENGTH} characters`}
        maxLength={
          PROJECT_LIMITS.DESCRIPTION_MAX_LENGTH
        }
        rows={4}
        disabled={isSubmitting}
      />

      {/* Project schedule */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DatePickerField
          label="Start Date (Optional)"
          name="startDate"
          value={form.startDate}
          onChange={handleChange}
          error={errors.startDate}
          disabled={isSubmitting}
        />

        <DatePickerField
          label="Due Date (Optional)"
          name="dueDate"
          value={form.dueDate}
          min={form.startDate || undefined}
          onChange={handleChange}
          error={errors.dueDate}
          disabled={isSubmitting}
        />
      </div>

      {/* Submission error */}

      {submitError && (
        <div
          role="alert"
          className="
            rounded-lg border border-danger/20
            bg-danger-soft p-4
            text-sm text-danger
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

      {/* Form actions */}

      <div
        className="
          flex flex-col gap-3
          border-t border-border pt-5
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
            isEdit
              ? "Saving..."
              : "Creating..."
          }
          disabled={isSubmitting}
          className="w-full sm:w-auto"
        >
          {isEdit
            ? "Save Changes"
            : "Create Project"}
        </Button>
      </div>
    </form>
  );
}