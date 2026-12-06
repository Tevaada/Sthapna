import { cn } from "@/lib/utils";

const progressVariants = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

const progressSizes = {
  sm: "h-1.5",
  md: "h-2",
  lg: "h-3",
};

export default function Progress({
  value = 0,
  label = "Progress",
  variant = "primary",
  size = "md",
  showLabel = true,
  className = "",
}) {
  const numericValue = Number(value);

  const safeValue = Number.isFinite(numericValue)
    ? Math.min(100, Math.max(0, numericValue))
    : 0;

  return (
    <div className={cn("w-full space-y-2", className)}>

      {showLabel && (
        <div className="flex items-center justify-between text-sm">

          <span className="text-muted">
            {label}
          </span>

          <span className="font-medium text-foreground">
            {Math.round(safeValue)}%
          </span>

        </div>
      )}

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}
        className={cn(
          "w-full overflow-hidden rounded-full",
          "bg-neutral-soft",
          progressSizes[size] ?? progressSizes.md
        )}
      >
        <div
          className={cn(
            "h-full rounded-full",
            "transition-all duration-300",
            "motion-reduce:transition-none",
            progressVariants[variant] ??
              progressVariants.primary
          )}
          style={{
            width: `${safeValue}%`,
          }}
        />
      </div>

    </div>
  );
}