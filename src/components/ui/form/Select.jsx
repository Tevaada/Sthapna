"use client";

import { useId } from "react";

import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

import FormField from "./FormField";

import {
  formControlStyles,
  formErrorStyles,
} from "./formStyles";

export default function Select({
  id,
  label,
  options = [],
  placeholder = "Select an option",
  required = false,
  error,
  helperText,
  className = "",
  ...props
}) {
  const generatedId = useId();

  const selectId = id ?? generatedId;

  const describedBy = error
    ? `${selectId}-error`
    : helperText
      ? `${selectId}-helper`
      : undefined;

  return (
    <FormField
      id={selectId}
      label={label}
      required={required}
      error={error}
      helperText={helperText}
    >

      <div className="relative">

        <select
          {...props}
          id={selectId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            [props["aria-describedby"], describedBy]
              .filter(Boolean)
              .join(" ") || undefined
          }
          className={cn(
            formControlStyles,
            "min-h-10 appearance-none py-2 pl-3 pr-10",
            error && formErrorStyles,
            className
          )}
        >

          <option value="" disabled>
            {placeholder}
          </option>

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}

        </select>

        <ChevronDown
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
        />

      </div>

    </FormField>
  );
}