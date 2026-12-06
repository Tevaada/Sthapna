import { cn } from "@/lib/utils";

export default function Card({
  children,
  className = "",
  ...props
}) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-lg border border-border",
        "bg-surface text-foreground",
        "shadow-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className = "",
  ...props
}) {
  return (
    <div
      {...props}
      className={cn(
        "flex flex-col gap-1.5 p-card",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  children,
  className = "",
  ...props
}) {
  return (
    <h2
      {...props}
      className={cn(
        "text-lg font-semibold",
        className
      )}
    >
      {children}
    </h2>
  );
}

export function CardDescription({
  children,
  className = "",
  ...props
}) {
  return (
    <p
      {...props}
      className={cn(
        "text-sm leading-relaxed text-muted",
        className
      )}
    >
      {children}
    </p>
  );
}

export function CardContent({
  children,
  className = "",
  ...props
}) {
  return (
    <div
      {...props}
      className={cn(
        "px-card pb-card",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardFooter({
  children,
  className = "",
  ...props
}) {
  return (
    <div
      {...props}
      className={cn(
        "flex flex-wrap items-center gap-3",
        "border-t border-border p-card",
        className
      )}
    >
      {children}
    </div>
  );
}