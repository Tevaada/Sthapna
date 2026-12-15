import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const spinnerSizes = {
  xs: 14,
  sm: 18,
  md: 24,
  lg: 32,
  xl: 48,
};

export default function LoadingSpinner({
  size = "md",
  label = "Loading...",
  showLabel = true,
  className = "",
}) {
  return (
    <div
      role="status"
      className={cn(
        "inline-flex flex-col items-center justify-center gap-3",
        className
      )}
    >
      <LoaderCircle
        size={spinnerSizes[size] ?? spinnerSizes.md}
        className="
          shrink-0 animate-spin text-primary
          motion-reduce:animate-none
        "
        aria-hidden="true"
      />

      <span
        className={cn(
          "text-sm text-muted",
          !showLabel && "sr-only"
        )}
      >
        {label}
      </span>
    </div>
  );
}