"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function WorkspaceError({
  error,
  reset,
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Workspace content unavailable"
      description="Something went wrong while displaying your workspace content."
    />
  );
}