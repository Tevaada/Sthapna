"use client";

import RouteError from "@/components/ui/feedback/RouteError";

export default function ProjectsError({
  error,
  reset,
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Unable to load projects"
      description="We could not display your workspace projects. Please try again."
    />
  );
}