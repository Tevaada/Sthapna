import { FolderOpen, Plus } from "lucide-react";

import Button from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/feedback";

import ProjectCard from "./ProjectCard";

export default function ProjectList({
  projects = [],
  onCreate,
  onEdit,
  onDelete,
}) {
  const isEmpty = projects.length === 0;

  return (
    <section className="mt-8">

      {/* Project List Header */}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

        <h2 className="text-xl font-semibold text-foreground">
          My Projects
        </h2>

        <span className="text-sm text-muted">
          {projects.length}{" "}
          {projects.length === 1 ? "project" : "projects"}
        </span>

      </div>

      {/* Empty State */}

      {isEmpty ? (
        <EmptyState
          icon={FolderOpen}
          title="No projects yet"
          description="Create your first project to start organizing tasks and collaborating with your workspace members."
          size="lg"
          action={
            onCreate ? (
              <Button
                icon={Plus}
                onClick={onCreate}
              >
                Create Project
              </Button>
            ) : null
          }
        />
      ) : (
        <div
          className="
            grid grid-cols-1 gap-4
            @2xl:grid-cols-2
            @5xl:grid-cols-3
          "
        >
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}

    </section>
  );
}