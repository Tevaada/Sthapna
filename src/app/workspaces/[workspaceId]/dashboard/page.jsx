import Link from "next/link";

import { notFound } from "next/navigation";

import {
  Folder,
  ListTodo,
  Users,
  CircleCheck,
  ArrowRight,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";

import StatCard from "@/components/ui/StatCard";

import ProjectCard from "@/features/projects/components/ProjectCard";

import {
  getWorkspaceById,
} from "@/data/workspaces";

import {
  getProjectsByWorkspaceId,
} from "@/data/projects";

export default async function DashboardPage({
  params,
}) {
  const { workspaceId } = await params;

  const workspace =
    getWorkspaceById(workspaceId);

  if (!workspace) {
    notFound();
  }

  const projects =
    getProjectsByWorkspaceId(workspaceId);

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const statistics = [
    {
      id: 1,
      title: "Total Projects",
      value: projects.length,
      icon: Folder,
      description: "Projects in this workspace",
    },

    {
      id: 2,
      title: "Active Tasks",
      value: workspace.activeTasks,
      icon: ListTodo,
      description: "Tasks currently active",
    },

    {
      id: 3,
      title: "Team Members",
      value: workspace.members,
      icon: Users,
      description: "Workspace members",
    },

    {
      id: 4,
      title: "Completed Projects",
      value: completedProjects,
      icon: CircleCheck,
      description: "Successfully completed",
    },
  ];

  return (
    <section className="p-4 md:p-page">

      <PageHeader
        title="Dashboard"
        description={`Welcome to ${workspace.name}.`}
      />

      {/* Statistics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((item) => (
          <StatCard
            key={item.id}
            title={item.title}
            value={item.value}
            icon={item.icon}
            description={item.description}
          />
        ))}

      </div>

      {/* Workspace Projects */}

      <section className="mt-section">

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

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
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            View All Projects

            <ArrowRight size={16} />

          </Link>

        </div>

        {projects.length === 0 ? (
          <p className="text-sm text-muted">
            No projects available.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">

            {projects.slice(0, 3).map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
              />
            ))}

          </div>
        )}

      </section>

    </section>
  );
}