"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

import FormField from "./FormField";

import {
  formControlStyles,
  formErrorStyles,
} from "./formStyles";

export default function Input({
  id,
  label,
  type = "text",
  icon: Icon,
  endAdornment,
  required = false,
  error,
  helperText,
  className = "",
  ...props
}) {
  const generatedId = useId();

  const inputId = id ?? generatedId;

  const describedBy = error
    ? `${inputId}-error`
    : helperText
      ? `${inputId}-helper`
      : undefined;

  return (
    <FormField
      id={inputId}
      label={label}
      required={required}
      error={error}
      helperText={helperText}
    >
      <div className="relative">

        {/* Leading Icon */}

        {Icon && (
          <Icon
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
        )}

        {/* Input Control */}

        <input
          {...props}
          id={inputId}
          type={type}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            [props["aria-describedby"], describedBy]
              .filter(Boolean)
              .join(" ") || undefined
          }
          className={cn(
            formControlStyles,
            "min-h-10 px-3 py-2",
            Icon && "pl-10",
            endAdornment && "pr-11",
            error && formErrorStyles,
            className
          )}
        />

        {/* Trailing Action */}

        {endAdornment && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {endAdornment}
          </div>
        )}

      </div>
    </FormField>
  );
}