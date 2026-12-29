import AuthGuard from "@/features/auth/components/AuthGuard";

import WorkspaceProvider from "@/features/workspaces/context/WorkspaceProvider";
import { ScheduleProvider } from "@/features/schedule/ScheduleProvider";

export default function WorkspacesLayout({ children }) {
  return (
    <AuthGuard>
      <WorkspaceProvider>
        <ScheduleProvider>{children}</ScheduleProvider>
      </WorkspaceProvider>
    </AuthGuard>
  );
}
