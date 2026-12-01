"use client";

import { useState } from "react";

import {
  Folder,
  Plus,
} from "lucide-react";

import Button from "@/components/ui/Button";

import {
  Input,
  Textarea,
} from "@/components/ui/form";

export default function ProjectForm({
  onAddProject,
}) {
  const [form, setForm] = useState({
    name: "",
    description: "",
  });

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

    const newProject = {
      name: form.name.trim(),
      description: form.description.trim(),
      status: "Pending",
    };

    onAddProject(newProject);

    setForm({
      name: "",
      description: "",
    });

    setErrors({});
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="w-full max-w-md space-y-5 rounded-lg border border-border bg-surface p-card"
    >

      <div>
        <h2 className="text-xl font-semibold">
          Create Project
        </h2>

        <p className="mt-1 text-sm text-muted">
          Provide information about your project.
        </p>
      </div>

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

      <Button
        type="submit"
        icon={Plus}
        size="lg"
        fullWidth
      >
        Create Project
      </Button>

    </form>
  );
}