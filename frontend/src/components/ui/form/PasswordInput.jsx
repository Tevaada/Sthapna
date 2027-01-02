"use client";

import { useState } from "react";

import {
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";

import Input from "./Input";

export default function PasswordInput({
  disabled = false,
  ...props
}) {
  const [showPassword, setShowPassword] =
    useState(false);

  return (
    <Input
      {...props}
      type={showPassword ? "text" : "password"}
      icon={Lock}
      disabled={disabled}
      endAdornment={
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setShowPassword((previous) => !previous);
          }}
          aria-label="Show password"
          aria-pressed={showPassword}
          className="flex items-center justify-center rounded-sm p-1 text-muted hover:text-foreground disabled:opacity-50"
        >
          {showPassword ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}