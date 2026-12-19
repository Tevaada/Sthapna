import WorkspaceGuard from "@/features/workspaces/components/WorkspaceGuard";

import {
  ProjectProvider,
} from "@/features/projects/context/ProjectProvider";

export default async function WorkspaceLayout({
  children,
  params,
}) {
  const { workspaceId } = await params;

  return (
    <WorkspaceGuard workspaceId={workspaceId}>
      <ProjectProvider
        key={workspaceId}
        workspaceId={workspaceId}
      >
        {children}
      </ProjectProvider>
    </WorkspaceGuard>
  );
}