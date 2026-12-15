import { cn } from "@/lib/utils";

export default function PageContainer({
  children,
  className = "",
}) {
  return (
    <section
      className={cn(
        "@container",
        "mx-auto w-full min-w-0",
        "max-w-[1600px]",
        "p-4 sm:p-6 xl:p-page",
        className
      )}
    >
      {children}
    </section>
  );
}