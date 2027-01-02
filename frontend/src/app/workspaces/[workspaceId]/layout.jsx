
import WorkspaceGuard from "@/features/workspaces/components/WorkspaceGuard";

import { ProjectProvider } from "@/features/projects/context/ProjectProvider";

import { TaskProvider } from "@/features/tasks/context/TaskProvider";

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
        <TaskProvider
          key={workspaceId}
          workspaceId={workspaceId}
        >
          {children}
        </TaskProvider>
      </ProjectProvider>
    </WorkspaceGuard>
  );
}
