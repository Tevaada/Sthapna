"use client";

import { useState, useRef } from "react";
import Link from "next/link";

import {
  FolderOpen,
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
  ErrorState,
} from "@/components/ui/feedback";

import ProjectCardSkeleton from "@/features/projects/components/ProjectCardSkeleton";

import { getErrorState } from "@/constants/errorStates";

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
  const [errorType, setErrorType] = useState(null);

  const requestInProgress = useRef(false);

  async function loadProjects(result) {
    if (requestInProgress.current) return;

    requestInProgress.current = true;

    setStatus("loading");
    setProjects([]);
    setErrorType(null);

    try {
      await new Promise((resolve) => {
        setTimeout(resolve, 1500);
      });

      if (result === "network") {
        throw new Error("network");
      }

      if (result === "server") {
        throw new Error("server");
      }

      if (result === "empty") {
        setProjects([]);
      } else {
        setProjects(mockProjects);
      }

      setStatus("success");

    } catch (error) {
      const type =
        error.message === "network" ||
        error.message === "server"
          ? error.message
          : "unexpected";

      setErrorType(type);
      setStatus("error");

    } finally {
      requestInProgress.current = false;
    }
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

        <Link
          href="/design-system/states/error"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-hover"
        >
          Error State Components
          <ArrowRight size={16} />
        </Link>

        <Link
          href="/design-system/states/route-demo"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-hover"
        >
          Next.js Route States
          <ArrowRight size={16} aria-hidden="true" />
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
            onClick={() => loadProjects("network")}
          >
            Network Error
          </Button>

          <Button
            variant="danger"
            disabled={isLoading}
            onClick={() => loadProjects("server")}
          >
            Server Error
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

        {/* Reusable Error State */}

        {status === "error" && (
          <ErrorState
            {...getErrorState(errorType)}
            announce
            action={
              <Button
                icon={RotateCcw}
                onClick={() => loadProjects("success")}
              >
                Try Again
              </Button>
            }
            secondaryAction={
              <Button
                variant="outline"
                onClick={() => {
                  setStatus("idle");
                  setErrorType(null);
                }}
              >
                Cancel
              </Button>
            }
          />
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
