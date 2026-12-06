import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  buttonVariants,
  buttonSizes,
  buttonIconSizes,
} from "./buttonVariants";

export default function Button({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconPosition = "left",
  loading = false,
  loadingText,
  disabled = false,
  fullWidth = false,
  type = "button",
  className = "",
  ...props
}) {
  const isDisabled = disabled || loading;

  const iconSize = buttonIconSizes[size] ?? 18;

  return (
    <button
      {...props}
      type={type}
      disabled={isDisabled}
      aria-busy={loading}
      className={cn(
        // Base styles
        "inline-flex items-center justify-center gap-2",
        "rounded-md font-medium",
        "transition-colors duration-200",
        "active:opacity-80",
        "focus-visible:ring-2",
        "focus-visible:ring-primary",
        "focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed",
        "disabled:opacity-50",

        // Variant
        buttonVariants[variant] ??
          buttonVariants.primary,

        // Size
        buttonSizes[size] ??
          buttonSizes.md,

        // Conditional styles
        fullWidth && "w-full",

        // Custom styles
        className
      )}
    >
      {/* Loading Icon */}

      {loading && (
        <LoaderCircle
          size={iconSize}
          className="shrink-0 animate-spin"
          aria-hidden="true"
        />
      )}

      {/* Left Icon */}

      {!loading &&
        Icon &&
        iconPosition === "left" && (
          <Icon
            size={iconSize}
            className="shrink-0"
            aria-hidden="true"
          />
        )}

      {/* Button Content */}

      {loading && loadingText
        ? loadingText
        : children}

      {/* Right Icon */}

      {!loading &&
        Icon &&
        iconPosition === "right" && (
          <Icon
            size={iconSize}
            className="shrink-0"
            aria-hidden="true"
          />
        )}
    </button>
  );
}