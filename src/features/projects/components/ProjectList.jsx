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
  isManager = false,
  onCreate,
  onEdit,
  onDelete,
  onManageMembers,
}) {
  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">
          {isManager
            ? "Workspace Projects"
            : "My Projects"}
        </h2>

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
            isManager
              ? "No projects yet"
              : "No assigned projects yet"
          }
          description={
            isManager
              ? "Create your first project to start organizing your workspace."
              : "Projects assigned to you by your teacher will appear here."
          }
          action={
            isManager && onCreate ? (
              <Button icon={Plus} onClick={onCreate}>
                Create Project
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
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
