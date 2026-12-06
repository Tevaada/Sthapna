import { notFound } from "next/navigation";

import PageHeader from "@/components/ui/PageHeader";

import ProjectManager from "@/features/projects/components/ProjectManager";

import { getWorkspaceById } from "@/data/workspaces";

import { getProjectsByWorkspaceId } from "@/data/projects";

export default async function ProjectsPage({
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

  return (
    <section className="p-4 md:p-page">

      <PageHeader
        title="Projects"
        description={`Manage projects in ${workspace.name}.`}
      />

      <ProjectManager
        key={workspaceId}
        workspaceId={workspaceId}
        initialProjects={projects}
      />

    </section>
  );
}