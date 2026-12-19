import PageContainer from "@/components/layout/PageContainer";

import WorkspacesHeader from "@/features/workspaces/components/WorkspacesHeader";

import WorkspaceManager from "@/features/workspaces/components/WorkspaceManager";

export default function WorkspacesPage() {
  return (
    <div className="min-h-dvh bg-background">
      <WorkspacesHeader />

      <main>
        <PageContainer>
          <WorkspaceManager />
        </PageContainer>
      </main>
    </div>
  );
}