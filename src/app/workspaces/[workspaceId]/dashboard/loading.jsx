import PageContainer from "@/components/layout/PageContainer";

import {
  Skeleton,
  StatCardSkeleton,
} from "@/components/ui/feedback";

import ProjectCardSkeleton from "@/features/projects/components/ProjectCardSkeleton";

export default function DashboardLoading() {
  return (
    <PageContainer>

      <p role="status" className="sr-only">
        Loading workspace dashboard...
      </p>

      <div aria-hidden="true">

        {/* Dashboard Header */}

        <div className="mb-8 space-y-3">

          <Skeleton className="h-8 w-48" />

          <Skeleton className="h-4 w-full max-w-sm" />

        </div>

        {/* Statistics Cards */}

        <div
          className="
            grid grid-cols-1 gap-4
            @lg:grid-cols-2
            @5xl:grid-cols-4
          "
        >
          {Array.from({ length: 4 }, (_, index) => (
            <StatCardSkeleton key={index} />
          ))}
        </div>

        {/* Workspace Projects */}

        <section className="mt-8 @lg:mt-section">

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

            <Skeleton className="h-6 w-44" />

            <Skeleton className="h-4 w-28" />

          </div>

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

        </section>

      </div>

    </PageContainer>
  );
}