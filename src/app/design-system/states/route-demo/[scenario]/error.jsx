"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function ScenarioError({
  error,
  reset,
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Route demonstration failed"
      description="This error was intentionally triggered to demonstrate the Next.js Error Boundary."
      backHref="/design-system/states/route-demo"
      backLabel="Back to Route Tests"
    />
  );
}