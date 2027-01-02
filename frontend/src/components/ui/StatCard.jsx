import Card from "./Card";

import { cn } from "@/lib/utils";

export default function StatCard({
  title,
  value,
  icon: Icon,
  description,
  centerValue = false,
  className = "",
}) {
  return (
    <Card className={cn("p-card", className)}>
      {Icon && (
        <div
          className="
            mb-4 flex h-10 w-10
            items-center justify-center
            rounded-md bg-primary-soft
            text-primary
          "
        >
          <Icon
            size={22}
            aria-hidden="true"
          />
        </div>
      )}

      <p className="text-sm font-medium text-muted">
        {title}
      </p>

      <p
        className={cn(
          "mt-2 text-3xl font-bold text-foreground",
          "tabular-nums",
          centerValue && "w-full text-center"
        )}
      >
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs text-muted">
          {description}
        </p>
      )}
    </Card>
  );
}