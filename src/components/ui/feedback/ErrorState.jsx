import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const errorStateSizes = {
  sm: {
    container: "px-4 py-6",
    iconContainer: "h-10 w-10",
    iconSize: 20,
    title: "text-base",
  },

  md: {
    container: "px-6 py-10",
    iconContainer: "h-14 w-14",
    iconSize: 28,
    title: "text-lg",
  },

  lg: {
    container: "px-6 py-16",
    iconContainer: "h-20 w-20",
    iconSize: 36,
    title: "text-xl",
  },
};

export default function ErrorState({
  icon: Icon = CircleAlert,
  title = "Something went wrong",
  description = "An unexpected error occurred. Please try again.",
  errorCode,
  action,
  secondaryAction,
  size = "md",
  bordered = true,
  announce = false,
  className = "",
}) {
  const styles =
    errorStateSizes[size] ?? errorStateSizes.md;

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col",
        "items-center justify-center gap-4",
        "rounded-lg text-center",
        styles.container,
        bordered &&
          "border border-border bg-surface",
        className
      )}
    >
      {/* Error Icon */}

      <div
        className={cn(
          "flex shrink-0 items-center justify-center",
          "rounded-full bg-danger-soft text-danger",
          styles.iconContainer
        )}
      >
        <Icon
          size={styles.iconSize}
          aria-hidden="true"
        />
      </div>

      {/* Error Content */}

      <div
        role={announce ? "alert" : undefined}
        className="max-w-sm space-y-2"
      >
        <h2
          className={cn(
            "wrap-break-word font-semibold text-foreground",
            styles.title
          )}
        >
          {title}
        </h2>

        {description && (
          <p className="wrap-break-word text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}

        {errorCode != null && (
          <span className="inline-flex rounded-md bg-danger-soft px-2 py-1 text-xs font-medium text-danger">
            Error {errorCode}
          </span>
        )}
      </div>

      {/* Recovery Actions */}

      {(action || secondaryAction) && (
        <div className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}