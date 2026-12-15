"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function DashboardError({
  error,
  reset,
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Unable to load dashboard"
      description="We could not display your workspace dashboard. Please try again."
    />
  );
}