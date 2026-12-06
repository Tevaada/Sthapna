"use client";

import { useState } from "react";

import {
  Mail,
  User,
  Send,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";

import {
  Input,
  Textarea,
  Select,
  PasswordInput,
} from "@/components/ui/form";

const categoryOptions = [
  {
    label: "Software Development",
    value: "software",
  },
  {
    label: "Research",
    value: "research",
  },
  {
    label: "UI/UX Design",
    value: "design",
  },
];

export default function FormShowcasePage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    category: "",
    description: "",
  });

  const [errors, setErrors] = useState({});

  const [message, setMessage] = useState("");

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

    setMessage("");
  }

  function validateForm() {
    const newErrors = {};

    if (form.name.trim().length < 3) {
      newErrors.name =
        "Name must contain at least 3 characters.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email =
        "Please enter a valid email address.";
    }

    if (form.password.length < 8) {
      newErrors.password =
        "Password must contain at least 8 characters.";
    }

    if (
      !categoryOptions.some(
        (option) => option.value === form.category
      )
    ) {
      newErrors.category =
        "Please select a category.";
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
      setMessage("");
      return;
    }

    setMessage("Form validated successfully!");
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-page">

      <PageHeader
        title="Form Components"
        description="Test the Sthapna reusable form system."
      />

      <div className="mx-auto max-w-xl space-y-6">

        <form
          noValidate
          onSubmit={handleSubmit}
          className="space-y-5 rounded-lg border border-border bg-surface p-card"
        >

          <h2 className="text-xl font-semibold">
            Interactive Form
          </h2>

          <Input
            label="Full Name"
            name="name"
            icon={User}
            placeholder="Enter your name"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            autoComplete="name"
            required
          />

          <Input
            label="Email Address"
            name="email"
            type="email"
            icon={Mail}
            placeholder="student@example.com"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
            autoComplete="email"
            required
          />

          <PasswordInput
            label="Password"
            name="password"
            placeholder="Enter your password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            helperText="Use at least 8 characters."
            autoComplete="new-password"
            required
          />

          <Select
            label="Category"
            name="category"
            options={categoryOptions}
            value={form.category}
            onChange={handleChange}
            error={errors.category}
            required
          />

          <Textarea
            label="Description"
            name="description"
            placeholder="Write a short description..."
            value={form.description}
            onChange={handleChange}
            error={errors.description}
            helperText={`${form.description.length}/200 characters`}
            maxLength={200}
            rows={4}
          />

          <Button
            type="submit"
            icon={Send}
            fullWidth
          >
            Submit Form
          </Button>

          <p
            role="status"
            className="text-sm font-medium text-success"
          >
            {message}
          </p>

        </form>

        <section className="space-y-4 rounded-lg border border-border bg-surface p-card">

          <h2 className="text-xl font-semibold">
            Other Input States
          </h2>

          <Input
            label="Disabled Input"
            defaultValue="Cannot edit this field"
            disabled
          />

          <Input
            label="Read-only Input"
            defaultValue="Workspace ID: 001"
            readOnly
          />

          <Input
            label="Deadline"
            type="date"
          />

          <Input
            label="Validation Error"
            defaultValue="Invalid value"
            error="This field contains an error."
          />

        </section>

      </div>

    </main>
  );
}