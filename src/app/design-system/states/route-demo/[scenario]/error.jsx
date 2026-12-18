"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function ScenarioError({
  error,
  retry,
}) {
  return (
    <RouteError
      error={error}
      retry={retry}
      title="Route demonstration failed"
      description="This error was intentionally triggered to demonstrate the Next.js Error Boundary."
      backHref="/design-system/states/route-demo"
      backLabel="Back to Route Tests"
    />
  );
}