import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";

import {
  LoadingSpinner,
  Skeleton,
  StatCardSkeleton,
} from "@/components/ui/feedback";

import ProjectCardSkeleton from "@/features/projects/components/ProjectCardSkeleton";

export default function LoadingComponentsPage() {
  return (
    <PageContainer>

      <Link
        href="/design-system/states"
        className="
          mb-5 inline-flex items-center gap-2
          text-sm font-medium text-primary
          hover:text-primary-hover
        "
      >
        <ArrowLeft size={16} />
        Back to UI States
      </Link>

      <PageHeader
        title="Loading Components"
        description="Reusable loading indicators and skeleton placeholders."
      />

      {/* LoadingSpinner showcase */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          LoadingSpinner
        </h2>

        <Card className="p-card">

          <div className="flex flex-wrap items-center justify-around gap-8">

            {["xs", "sm", "md", "lg", "xl"].map(
              (size) => (
                <LoadingSpinner
                  key={size}
                  size={size}
                  label={size.toUpperCase()}
                />
              )
            )}

          </div>

        </Card>

      </section>

      {/* Skeleton showcase */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          Skeleton Variants
        </h2>

        <Card className="space-y-6 p-card">

          <div>
            <h3 className="mb-3 text-sm font-medium">
              Text
            </h3>

            <div className="space-y-2" aria-hidden="true">

              <Skeleton
                variant="text"
                className="h-4 w-3/4"
              />

              <Skeleton
                variant="text"
                className="h-3 w-full"
              />

              <Skeleton
                variant="text"
                className="h-3 w-2/3"
              />

            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-medium">
              Rectangle
            </h3>

            <Skeleton className="h-32 w-full" />
          </div>

          <div>
            <h3 className="mb-3 text-sm font-medium">
              Circle
            </h3>

            <div className="flex items-center gap-4">

              <Skeleton
                variant="circle"
                className="h-8 w-8"
              />

              <Skeleton
                variant="circle"
                className="h-12 w-12"
              />

              <Skeleton
                variant="circle"
                className="h-16 w-16"
              />

            </div>
          </div>

        </Card>

      </section>

      {/* Dashboard loading showcase */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          Dashboard Loading State
        </h2>

        <p role="status" className="sr-only">
          Loading statistics...
        </p>

        <div
          aria-busy="true"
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

      </section>

      {/* Project loading showcase */}

      <section>

        <h2 className="mb-4 text-xl font-semibold">
          Projects Loading State
        </h2>

        <p role="status" className="sr-only">
          Loading projects...
        </p>

        <div
          aria-busy="true"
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

    </PageContainer>
  );
}