import PageContainer from "@/components/layout/PageContainer";

import { Skeleton } from "@/components/ui/feedback";

import ProjectCardSkeleton from "@/features/projects/components/ProjectCardSkeleton";

export default function ProjectsLoading() {
  return (
    <PageContainer>

      {/* Accessible Loading Message */}

      <p role="status" className="sr-only">
        Loading projects...
      </p>

      <div aria-hidden="true">

        {/* Page Header Skeleton */}

        <div className="mb-8 space-y-3">

          <Skeleton className="h-8 w-40" />

          <Skeleton className="h-4 w-full max-w-sm" />

        </div>

        {/* Toolbar Skeleton */}

        <div
          className="
            flex flex-col gap-3
            @lg:flex-row
            @lg:items-center
            @lg:justify-between
          "
        >
          <Skeleton className="h-4 w-full max-w-64" />

          <Skeleton className="h-10 w-full @lg:w-36" />

        </div>

        {/* Project List Header */}

        <div className="mb-4 mt-8 flex items-center justify-between gap-3">

          <Skeleton className="h-6 w-32" />

          <Skeleton className="h-4 w-20" />

        </div>

        {/* Project Card Skeletons */}

        <div
          className="
            grid grid-cols-1 gap-4
            @2xl:grid-cols-2
            @5xl:grid-cols-3
          "
        >
          {Array.from({ length: 3 }, (_, index) => (
            <ProjectCardSkeleton key={index} />
          ))}
        </div>

      </div>

    </PageContainer>
  );
}