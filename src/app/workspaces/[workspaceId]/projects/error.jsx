"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function ProjectsError({
  error,
  retry,
}) {
  return (
    <RouteError
      error={error}
      retry={retry}
      title="Unable to load projects"
      description="We could not display your workspace projects. Please try again."
    />
  );
}