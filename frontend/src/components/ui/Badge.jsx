import { cn } from "@/lib/utils";

const badgeVariants = {
  default:
    "bg-neutral-soft text-foreground",

  primary:
    "bg-primary-soft text-primary",

  success:
    "bg-success-soft text-success",

  warning:
    "bg-warning-soft text-warning",

  danger:
    "bg-danger-soft text-danger",

  info:
    "bg-info-soft text-info",

  outline:
    "border border-border text-muted",
};

const badgeSizes = {
  sm: "px-2 py-0.5 text-xs",

  md: "px-2.5 py-1 text-xs",

  lg: "px-3 py-1.5 text-sm",
};

export default function Badge({
  children,
  variant = "default",
  size = "md",
  dot = false,
  className = "",
  ...props
}) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex w-fit items-center gap-1.5",
        "rounded-full font-medium",
        badgeVariants[variant] ??
          badgeVariants.default,
        badgeSizes[size] ??
          badgeSizes.md,
        className
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-current"
        />
      )}

      {children}
    </span>
  );
}