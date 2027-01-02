import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

const emptyStateSizes = {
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

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No data available",
  description,
  action,
  size = "md",
  bordered = true,
  className = "",
}) {
  const styles =
    emptyStateSizes[size] ?? emptyStateSizes.md;

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col",
        "items-center justify-center gap-4",
        "rounded-lg text-center",
        styles.container,
        bordered &&
          "border border-dashed border-border bg-surface",
        className
      )}
    >
      {/* Empty State Icon */}

      <div
        className={cn(
          "flex shrink-0 items-center justify-center",
          "rounded-full bg-primary-soft text-primary",
          styles.iconContainer
        )}
      >
        <Icon
          size={styles.iconSize}
          aria-hidden="true"
        />
      </div>

      {/* Empty State Content */}

      <div className="max-w-sm space-y-2">

        <h2
          className={cn(
            "break-words font-semibold text-foreground",
            styles.title
          )}
        >
          {title}
        </h2>

        {description && (
          <p className="break-words text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}

      </div>

      {/* Optional Action */}

      {action && (
        <div className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-3">
          {action}
        </div>
      )}

    </div>
  );
}