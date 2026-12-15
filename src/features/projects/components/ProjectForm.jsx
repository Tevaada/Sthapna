"use client";

import { useState } from "react";
import { Folder, Plus, Save } from "lucide-react";

import Button from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/form";

export default function ProjectForm({
  mode = "create",
  initialValues = {},
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === "edit";

  const [form, setForm] = useState(() => ({
    name: initialValues.name ?? "",
    description: initialValues.description ?? "",
  }));

  const [errors, setErrors] = useState({});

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
  }

  function validateForm() {
    const newErrors = {};

    if (form.name.trim().length < 3) {
      newErrors.name =
        "Project name must contain at least 3 characters.";
    }

    if (form.description.length > 200) {
      newErrors.description =
        "Description cannot exceed 200 characters.";
    }

    return newErrors;
  }

  function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validateForm();

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const projectData = {
      name: form.name.trim(),
      description: form.description.trim(),
    };

    onSubmit?.(projectData);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* Project Name */}

      <Input
        label="Project Name"
        name="name"
        icon={Folder}
        placeholder="Enter project name"
        value={form.name}
        onChange={handleChange}
        error={errors.name}
        required
      />

      {/* Project Description */}

      <Textarea
        label="Description"
        name="description"
        placeholder="Describe your project..."
        value={form.description}
        onChange={handleChange}
        error={errors.description}
        helperText={`${form.description.length}/200 characters`}
        maxLength={200}
        rows={4}
      />

      {/* Responsive Form Actions */}

      <div
        className="
          flex flex-col gap-3
          border-t border-border pt-5
          sm:flex-row sm:justify-end
        "
      >
        {onCancel && (
          <Button
            variant="outline"
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
        )}

        <Button
          type="submit"
          icon={isEdit ? Save : Plus}
          className="w-full sm:w-auto"
        >
          {isEdit ? "Save Changes" : "Create Project"}
        </Button>
      </div>
    </form>
  );
}