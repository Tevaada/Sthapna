import Link from "next/link";

import {
  ArrowRight,
  CircleCheck,
  Clock,
  CircleDashed,
  FolderKanban,
} from "lucide-react";

import Card from "@/components/ui/Card";

import ProjectCard from "@/features/projects/components/ProjectCard";

function ProjectStatusItem({
  title,
  value,
  icon: Icon,
  className,
}) {
  return (
    <div
      className={`
        rounded-lg p-4
        ${className}
      `}
    >
      <Icon
        size={22}
        aria-hidden="true"
      />

      <p className="mt-2 text-center text-2xl font-bold tabular-nums">
        {value}
      </p>

      <p className="mt-1 text-center text-sm font-medium">
        {title}
      </p>
    </div>
  );
}

export default function DashboardProjects({
  workspaceId,
  projects,
  summary,
  isManager = false,
}) {
  const projectsUrl =
    `/workspaces/${workspaceId}/projects`;

  const statuses = [
    {
      title: "Completed",
      value: summary.completed,
      icon: CircleCheck,
      className: "bg-success-soft text-success",
    },
    {
      title: "In Progress",
      value: summary.inProgress,
      icon: Clock,
      className: "bg-primary-soft text-primary",
    },
    {
      title: "Pending",
      value: summary.pending,
      icon: CircleDashed,
      className: "bg-warning-soft text-warning",
    },
  ];

  const progress = Number.isFinite(summary.averageProgress)
    ? Math.min(100, Math.max(0, summary.averageProgress))
    : 0;

  return (
    <section
      aria-labelledby="project-overview-title"
      className="mt-8 @lg:mt-section"
    >
      {/* Section Header */}

      <div
        className="
          mb-4 flex flex-col gap-3
          @lg:flex-row
          @lg:items-center
          @lg:justify-between
        "
      >
        <div>
          <h2
            id="project-overview-title"
            className="text-xl font-semibold text-foreground"
          >
            {isManager
              ? "Project Overview"
              : "My Project Overview"}
          </h2>

          <p className="mt-1 text-sm text-muted">
            {isManager
              ? "Monitor your workspace project progress."
              : "Track the progress of your assigned projects."}
          </p>
        </div>

        <Link
          href={projectsUrl}
          className="
            inline-flex w-fit items-center gap-2
            text-sm font-medium text-primary
            hover:text-primary-hover
          "
        >
          View All Projects

          <ArrowRight
            size={16}
            aria-hidden="true"
          />
        </Link>
      </div>

      {/* Project Status Summary */}

      <Card className="p-4 sm:p-card">
        <div
          className="
            grid grid-cols-1 gap-3
            @lg:grid-cols-3
          "
        >
          {statuses.map((status) => (
            <ProjectStatusItem
              key={status.title}
              title={status.title}
              value={status.value}
              icon={status.icon}
              className={status.className}
            />
          ))}
        </div>

        {/* Overall Project Progress */}

        <div
          className="
            mt-6 rounded-lg border
            border-border p-4
          "
        >
          <div
            className="
              mb-3 flex items-center
              justify-between gap-3
            "
          >
            <h3 className="text-sm font-semibold text-foreground">
              {isManager
                ? "Overall Project Progress"
                : "My Project Progress"}
            </h3>

            <span className="text-xl font-bold text-primary tabular-nums">
              {progress}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={
              isManager
                ? "Overall project progress"
                : "My project progress"
            }
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="
              h-2.5 w-full overflow-hidden
              rounded-full bg-neutral-soft
            "
          >
            <div
              className="
                h-full rounded-full
                bg-primary transition-all
                duration-300
              "
              style={{
                width: `${progress}%`,
              }}
            />
          </div>

          <p className="mt-3 text-xs text-muted">
            {projects.length === 0
              ? "No projects available to calculate progress."
              : isManager
                ? "Average progress across all workspace projects."
                : "Average progress across your assigned projects."}
          </p>
        </div>
      </Card>

      {/* Workspace Project Cards */}

      <div className="mt-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">
          {isManager
            ? "Workspace Projects"
            : "My Projects"}
        </h3>

        {projects.length === 0 ? (
          <div
            className="
              flex min-h-52 flex-col
              items-center justify-center
              rounded-lg border border-dashed
              border-border bg-surface
              p-6 text-center
            "
          >
            <div
              className="
                mb-4 flex h-12 w-12
                items-center justify-center
                rounded-lg bg-primary-soft
                text-primary
              "
            >
              <FolderKanban
                size={24}
                aria-hidden="true"
              />
            </div>

            <h4 className="font-semibold text-foreground">
              {isManager
                ? "No projects yet"
                : "No assigned projects yet"}
            </h4>

            <p className="mt-2 max-w-sm text-sm text-muted">
              {isManager
                ? "Projects in this workspace will appear here once they are available."
                : "Projects related to your assigned tasks will appear here."}
            </p>

            <Link
              href={projectsUrl}
              className="
                mt-4 inline-flex items-center gap-2
                text-sm font-medium text-primary
                hover:text-primary-hover
              "
            >
              Go to Projects

              <ArrowRight
                size={16}
                aria-hidden="true"
              />
            </Link>
          </div>
        ) : (
          <div
            className="
              grid grid-cols-1 gap-4
              @2xl:grid-cols-2
              @5xl:grid-cols-3
            "
          >
            {projects.slice(0, 3).map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
