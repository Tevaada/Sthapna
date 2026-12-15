import { notFound } from "next/navigation";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";

import ProjectManager from "@/features/projects/components/ProjectManager";

import { getWorkspaceById } from "@/data/workspaces";
import { getProjectsByWorkspaceId } from "@/data/projects";

export default async function ProjectsPage({ params }) {
  const { workspaceId } = await params;

  const workspace = getWorkspaceById(workspaceId);

  if (!workspace) {
    notFound();
  }

  const projects = getProjectsByWorkspaceId(workspaceId);

  return (
    <PageContainer>

      <PageHeader
        title="Projects"
        description={`Manage projects in ${workspace.name}.`}
      />

      <ProjectManager
        key={workspaceId}
        workspaceId={workspaceId}
        initialProjects={projects}
      />

    </PageContainer>
  );
}