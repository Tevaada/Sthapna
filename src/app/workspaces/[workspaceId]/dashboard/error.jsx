"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function DashboardError({
  error,
  retry,
}) {
  return (
    <RouteError
      error={error}
      retry={retry}
      title="Unable to load dashboard"
      description="We could not display your workspace dashboard. Please try again."
    />
  );
}