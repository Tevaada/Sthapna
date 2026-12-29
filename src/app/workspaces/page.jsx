import PageContainer from "@/components/layout/PageContainer";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import WorkspaceManager from "@/features/workspaces/components/WorkspaceManager";

export default function WorkspacesPage() {
  return (
    <WorkspaceShell>
      <PageContainer>
        <WorkspaceManager />
      </PageContainer>
    </WorkspaceShell>
  );
}
