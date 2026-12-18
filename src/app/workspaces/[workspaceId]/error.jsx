"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function WorkspaceError({
  error,
  retry,
}) {
  return (
    <RouteError
      error={error}
      retry={retry}
      title="Workspace content unavailable"
      description="Something went wrong while displaying your workspace content."
    />
  );
}