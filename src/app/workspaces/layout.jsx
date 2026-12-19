import AuthGuard from "@/features/auth/components/AuthGuard";

import WorkspaceProvider from "@/features/workspaces/context/WorkspaceProvider";

export default function WorkspacesLayout({ children }) {
  return (
    <AuthGuard>
      <WorkspaceProvider>
        {children}
      </WorkspaceProvider>
    </AuthGuard>
  );
}