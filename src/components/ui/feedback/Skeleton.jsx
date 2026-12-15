import { cn } from "@/lib/utils";

const skeletonVariants = {
  text: "rounded-md",
  rectangle: "rounded-lg",
  circle: "rounded-full",
};

export default function Skeleton({
  variant = "rectangle",
  className = "",
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "shrink-0 bg-neutral-soft",
        "animate-pulse",
        "motion-reduce:animate-none",
        skeletonVariants[variant] ??
          skeletonVariants.rectangle,
        className
      )}
    />
  );
}