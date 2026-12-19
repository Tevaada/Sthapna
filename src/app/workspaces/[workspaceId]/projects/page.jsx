"use client";

import { useParams } from "next/navigation";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";

import ProjectManager from "@/features/projects/components/ProjectManager";

import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";

import { getProjectsByWorkspaceId } from "@/data/projects";

export default function ProjectsPage() {
  const { workspaceId } = useParams();

  const { getWorkspaceById } = useWorkspaces();

  const result = getWorkspaceById(workspaceId);

  if (!result) {
    return null;
  }

  const { workspace } = result;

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