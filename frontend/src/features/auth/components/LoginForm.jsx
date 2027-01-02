
"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, LogIn } from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import PasswordInput from "@/components/ui/form/PasswordInput";

import { useAuth } from "../context/AuthProvider";
import { useToast } from "@/components/ui/feedback/ToastProvider";
import { authPageHref } from "../utils/authDestination";

export default function LoginForm({ destination }) {
  const router = useRouter();

  const { login } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    email: "",
    password: "",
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

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!form.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (!emailPattern.test(form.email.trim())) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      newErrors.password = "Password is required.";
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
      const user = await login({
        email: form.email.trim(),
        password: form.password,
      });

      showToast({
        type: "success",
        title: "Login successful",
        description: `Welcome back, ${user.fullName}!`,
      });

      router.replace(destination);

    } catch (error) {
      setSubmitError(
        error.message ||
        "Unable to sign in. Please try again."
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
        className="space-y-5"
      >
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
          placeholder="Enter your password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="current-password"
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
              Unable to sign in
            </p>

            <p className="mt-1">{submitError}</p>
          </div>
        )}

        <Button
          type="submit"
          icon={LogIn}
          size="lg"
          loading={isSubmitting}
          loadingText="Signing in..."
          fullWidth
        >
          Sign In
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        Don&apos;t have an account?{" "}

        <Link
          href={authPageHref("/signup", destination)}
          className="font-semibold text-primary hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
