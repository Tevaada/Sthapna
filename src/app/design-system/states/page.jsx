"use client";

import { useState } from "react";
import Link from "next/link";

import {
  FolderOpen,
  CircleAlert,
  Folder,
  ArrowRight,
  RotateCcw,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import PageContainer from "@/components/layout/PageContainer";

import {
  LoadingSpinner,
  EmptyState,
} from "@/components/ui/feedback";

import ProjectCardSkeleton from "@/features/projects/components/ProjectCardSkeleton";

const mockProjects = [
  {
    id: "p1",
    name: "Sthapna Platform",
    description: "Student collaboration platform",
  },
  {
    id: "p2",
    name: "Database System",
    description: "Database design project",
  },
];

export default function UIStatesPage() {
  const [status, setStatus] = useState("idle");
  const [projects, setProjects] = useState([]);

  async function loadProjects(result) {
    setStatus("loading");
    setProjects([]);

    await new Promise((resolve) => {
      setTimeout(resolve, 1500);
    });

    if (result === "error") {
      setStatus("error");
      return;
    }

    if (result === "empty") {
      setProjects([]);
      setStatus("success");
      return;
    }

    setProjects(mockProjects);
    setStatus("success");
  }

  const isLoading = status === "loading";

  return (
    <PageContainer>

      <PageHeader
        title="UI States"
        description="Learn how to handle asynchronous UI states."
      />

      {/* Component Navigation */}

      <div className="mb-6 flex flex-wrap gap-4">

        <Link
          href="/design-system/states/loading"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-hover"
        >
          Loading Components
          <ArrowRight size={16} />
        </Link>

        <Link
          href="/design-system/states/empty"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-hover"
        >
          Empty State Components
          <ArrowRight size={16} />
        </Link>

      </div>

      {/* Simulation Controls */}

      <Card className="p-card">

        <h2 className="mb-4 text-lg font-semibold">
          Simulate API Response
        </h2>

        <div className="flex flex-wrap gap-3">

          <Button
            disabled={isLoading}
            onClick={() => loadProjects("success")}
          >
            Load Projects
          </Button>

          <Button
            variant="outline"
            disabled={isLoading}
            onClick={() => loadProjects("empty")}
          >
            Simulate Empty
          </Button>

          <Button
            variant="danger"
            disabled={isLoading}
            onClick={() => loadProjects("error")}
          >
            Simulate Error
          </Button>

        </div>

        <p className="mt-4 text-sm text-muted">
          Current status: {status}
        </p>

      </Card>

      {/* Loading Announcement */}

      {isLoading && (
        <LoadingSpinner
          size="sm"
          label="Loading projects..."
          className="mt-6 flex-row"
        />
      )}

      {/* UI State Preview */}

      <section
        className="mt-8"
        aria-busy={isLoading}
        aria-label="Project results"
      >

        {/* Idle State */}

        {status === "idle" && (
          <Card className="p-card text-center">

            <p className="text-muted">
              Select a simulation to begin.
            </p>

          </Card>
        )}

        {/* Loading State */}

        {isLoading && (
          <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">

            {Array.from({ length: 2 }, (_, index) => (
              <ProjectCardSkeleton key={index} />
            ))}

          </div>
        )}

        {/* Error State */}

        {status === "error" && (
          <Card className="p-card text-center">

            <div className="flex flex-col items-center gap-3">

              <CircleAlert
                size={40}
                className="text-danger"
                aria-hidden="true"
              />

              <h2 className="text-lg font-semibold">
                Unable to load projects
              </h2>

              <p role="alert" className="text-sm text-muted">
                Something went wrong. Please try again.
              </p>

              <Button
                variant="outline"
                onClick={() => loadProjects("success")}
              >
                Try Again
              </Button>

            </div>

          </Card>
        )}

        {/* Reusable Empty State */}

        {status === "success" && projects.length === 0 && (
          <EmptyState
            icon={FolderOpen}
            title="No projects yet"
            description="This workspace does not have any projects."
            action={
              <Button
                variant="outline"
                icon={RotateCcw}
                onClick={() => loadProjects("success")}
              >
                Load Sample Projects
              </Button>
            }
          />
        )}

        {/* Success State */}

        {status === "success" && projects.length > 0 && (
          <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">

            {projects.map((project) => (
              <Card
                key={project.id}
                className="p-card"
              >

                <Folder
                  size={28}
                  className="mb-3 text-primary"
                  aria-hidden="true"
                />

                <h2 className="font-semibold">
                  {project.name}
                </h2>

                <p className="mt-2 text-sm text-muted">
                  {project.description}
                </p>

              </Card>
            ))}

          </div>
        )}

      </section>

    </PageContainer>
  );
}