import { cn } from "@/lib/utils";

export default function TableContainer({
  children,
  label = "Scrollable data table",
  className = "",
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "w-full min-w-0",
        "overflow-x-auto",
        "rounded-lg border border-border",
        "bg-surface",
        className
      )}
    >
      {children}
    </div>
  );
}