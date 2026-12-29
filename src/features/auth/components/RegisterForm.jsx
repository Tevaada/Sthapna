
"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  User,
  Mail,
  UserPlus,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import PasswordInput from "@/components/ui/form/PasswordInput";

import RoleSelector from "./RoleSelector";

import { useAuth } from "../context/AuthProvider";
import { useToast } from "@/components/ui/feedback/ToastProvider";
import { authPageHref } from "../utils/authDestination";

export default function RegisterForm({ destination }) {
  const router = useRouter();

  const { register } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    role: "",
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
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
      ...(name === "password"
        ? { confirmPassword: "" }
        : {}),
    }));

    setSubmitError("");
  }

  function handleRoleChange(role) {
    setForm((previous) => ({
      ...previous,
      role,
    }));

    setErrors((previous) => ({
      ...previous,
      role: "",
    }));

    setSubmitError("");
  }

  function validate() {
    const newErrors = {};

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!["student", "teacher"].includes(form.role)) {
      newErrors.role = "Please select your account type.";
    }

    if (!form.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    } else if (form.fullName.trim().length < 2) {
      newErrors.fullName =
        "Full name must contain at least 2 characters.";
    }

    if (!form.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (!emailPattern.test(form.email.trim())) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      newErrors.password = "Password is required.";
    } else if (form.password.length < 8) {
      newErrors.password =
        "Password must contain at least 8 characters.";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword =
        "Please confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword =
        "Passwords do not match.";
    }

    return newErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current) return;

    const validationErrors = validate();

    setErrors(validationErrors);
    setSubmitError("");

    if (Object.keys(validationErrors).length > 0) {
      event.currentTarget.querySelector(`[name="${Object.keys(validationErrors)[0]}"]`)?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const user = await register({
        role: form.role,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      showToast({
        type: "success",
        title: "Account created",
        description: `Welcome to Sthapna, ${user.fullName}!`,
      });

      router.replace(destination);

    } catch (error) {
      setSubmitError(
        error.message ||
        "Unable to create your account. Please try again."
      );

      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
        className="space-y-4"
      >
        <RoleSelector
          value={form.role}
          onChange={handleRoleChange}
          error={errors.role}
          disabled={isSubmitting}
        />

        <Input
          label="Full name"
          name="fullName"
          icon={User}
          placeholder="Enter your full name"
          value={form.fullName}
          onChange={handleChange}
          error={errors.fullName}
          autoComplete="name"
          disabled={isSubmitting}
          required
        />

        <Input
          label="Email address"
          name="email"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          autoComplete="email"
          disabled={isSubmitting}
          required
        />

        <PasswordInput
          label="Password"
          name="password"
          placeholder="Create a password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          helperText="Use at least 8 characters."
          autoComplete="new-password"
          disabled={isSubmitting}
          required
        />

        <PasswordInput
          label="Confirm password"
          name="confirmPassword"
          placeholder="Confirm your password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          autoComplete="new-password"
          disabled={isSubmitting}
          required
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
              Unable to create account
            </p>

            <p className="mt-1">{submitError}</p>
          </div>
        )}

        <Button
          type="submit"
          icon={UserPlus}
          size="lg"
          loading={isSubmitting}
          loadingText="Creating account..."
          fullWidth
        >
          Create Account
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}

        <Link
          href={authPageHref("/login", destination)}
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
