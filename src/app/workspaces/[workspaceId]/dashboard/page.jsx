"use client";

import Link from "next/link";

import { useParams } from "next/navigation";

import {
  Folder,
  ListTodo,
  Users,
  CircleCheck,
  ArrowRight,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";

import ProjectCard from "@/features/projects/components/ProjectCard";

import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";

import { getProjectsByWorkspaceId } from "@/data/projects";

export default function DashboardPage() {
  const { workspaceId } = useParams();

  const { getWorkspaceById } = useWorkspaces();

  const result = getWorkspaceById(workspaceId);

  if (!result) {
    return null;
  }

  const { workspace } = result;

  const projects = getProjectsByWorkspaceId(workspaceId);

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const statistics = [
    {
      title: "Total Projects",
      value: projects.length,
      icon: Folder,
      description: "Projects in this workspace",
    },
    {
      title: "Active Tasks",
      value: workspace.activeTasks,
      icon: ListTodo,
      description: "Tasks currently active",
    },
    {
      title: "Team Members",
      value: workspace.members,
      icon: Users,
      description: "Workspace members",
    },
    {
      title: "Completed Projects",
      value: completedProjects,
      icon: CircleCheck,
      description: "Successfully completed",
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Dashboard"
        description={`Welcome to ${workspace.name}.`}
      />

      {/* Statistics Grid */}

      <div
        className="
          grid grid-cols-1 gap-4
          @lg:grid-cols-2
          @5xl:grid-cols-4
        "
      >
        {statistics.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            description={stat.description}
          />
        ))}
      </div>

      {/* Workspace Projects */}

      <section className="mt-8 @lg:mt-section">
        <div
          className="
            mb-4 flex flex-col gap-3
            @lg:flex-row
            @lg:items-center
            @lg:justify-between
          "
        >
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Workspace Projects
            </h2>

            <p className="mt-1 text-sm text-muted">
              Overview of your current projects.
            </p>
          </div>

          <Link
            href={`/workspaces/${workspaceId}/projects`}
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

        {projects.length === 0 ? (
          <div
            className="
              rounded-lg border border-dashed
              border-border bg-surface
              p-6 text-center
            "
          >
            <p className="text-sm text-muted">
              No projects available.
            </p>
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
      </section>
    </PageContainer>
  );
}