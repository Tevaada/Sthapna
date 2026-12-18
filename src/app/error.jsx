"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function AppError({
  error,
  retry,
}) {
  return (
    <RouteError
      error={error}
      retry={retry}
      title="Something went wrong"
      description="Sthapna encountered an unexpected problem. Please try again."
      backHref="/"
      backLabel="Go Home"
    />
  );
}