import { notFound } from "next/navigation";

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
    <section className="p-8">

      <h1 className="text-3xl font-bold text-slate-800">
        Projects
      </h1>

      <p className="mt-2 text-slate-500">
        Manage projects in {workspace.name}.
      </p>

      <ProjectManager
        key={workspaceId}
        workspaceId={workspaceId}
        initialProjects={projects}
      />

    </section>
  );
}