"use client";

import {
  FolderOpen,
  Plus,
} from "lucide-react";

import { EmptyState } from "@/components/ui/feedback";
import Button from "@/components/ui/Button";

import ProjectCard from "./ProjectCard";

export default function ProjectList({
  projects = [],
  workspaceId,
  view = "grid",
  isFiltering = false,
  isManager = false,
  onCreate,
  onEdit,
  onDelete,
  onManageMembers,
}) {
  return (
    <section className="mt-4">
      <div className="mb-4">
        <span className="text-sm text-muted">
          {projects.length}{" "}
          {projects.length === 1
            ? "project"
            : "projects"}
        </span>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={
            isFiltering ? "No matching projects" : isManager
              ? "No projects yet"
              : "No assigned projects yet"
          }
          description={
            isFiltering ? "Try a different search." : isManager
              ? "Create your first project to start organizing your workspace."
              : "Projects assigned to you by your teacher will appear here."
          }
          action={
            !isFiltering && isManager && onCreate ? (
              <Button icon={Plus} onClick={onCreate}>
                Create Project
              </Button>
            ) : null
          }
        />
      ) : (
        <div className={view === "list" ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 gap-4 @min-[560px]:grid-cols-2"}>
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              workspaceId={workspaceId}
              view={view}
              onEdit={
                isManager ? onEdit : undefined
              }
              onDelete={
                isManager ? onDelete : undefined
              }
              onManageMembers={
                isManager
                  ? onManageMembers
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
