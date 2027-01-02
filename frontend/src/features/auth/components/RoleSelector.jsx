
"use client";

import {
  GraduationCap,
  Presentation,
} from "lucide-react";

import { cn } from "@/lib/utils";

const roles = [
  {
    value: "student",
    label: "Student",
    icon: GraduationCap,
  },
  {
    value: "teacher",
    label: "Teacher",
    icon: Presentation,
  },
];

export default function RoleSelector({
  value,
  onChange,
  error,
  disabled = false,
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-1.5 text-sm font-medium text-foreground">
        I am a
        <span className="ml-1 text-danger">*</span>
      </legend>

      <div className="grid grid-cols-2 gap-3">
        {roles.map((role) => {
          const Icon = role.icon;
          const isSelected = value === role.value;

          return (
            <label
              key={role.value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border px-2",
                "text-center transition-colors",
                "focus-within:ring-2 focus-within:ring-primary",
                isSelected
                  ? "border-primary bg-primary-soft"
                  : "border-border bg-surface hover:bg-neutral-soft",
                disabled && "cursor-not-allowed opacity-60"
              )}
            >
              <input
                type="radio"
                name="role"
                value={role.value}
                checked={isSelected}
                onChange={() => onChange(role.value)}
                className="sr-only"
                aria-describedby={
                  error ? "role-error" : undefined
                }
                required
              />

              <Icon
                size={18}
                aria-hidden="true"
                className={cn(
                  isSelected
                    ? "text-primary"
                    : "text-muted"
                )}
              />

              <span
                className={cn(
                  "text-sm font-semibold",
                  isSelected
                    ? "text-primary"
                    : "text-foreground"
                )}
              >
                {role.label}
              </span>

            </label>
          );
        })}
      </div>

      {error && (
        <p
          id="role-error"
          role="alert"
          className="mt-2 text-sm text-danger"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}
