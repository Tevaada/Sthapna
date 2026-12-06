"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

import FormField from "./FormField";

import {
  formControlStyles,
  formErrorStyles,
} from "./formStyles";

export default function Textarea({
  id,
  label,
  required = false,
  error,
  helperText,
  rows = 4,
  className = "",
  ...props
}) {
  const generatedId = useId();

  const textareaId = id ?? generatedId;

  const describedBy = error
    ? `${textareaId}-error`
    : helperText
      ? `${textareaId}-helper`
      : undefined;

  return (
    <FormField
      id={textareaId}
      label={label}
      required={required}
      error={error}
      helperText={helperText}
    >

      <textarea
        {...props}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          [props["aria-describedby"], describedBy]
            .filter(Boolean)
            .join(" ") || undefined
        }
        className={cn(
          formControlStyles,
          "resize-y px-3 py-2",
          error && formErrorStyles,
          className
        )}
      />

    </FormField>
  );
}