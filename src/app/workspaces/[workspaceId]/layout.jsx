import WorkspaceGuard from "@/features/workspaces/components/WorkspaceGuard";

export default async function WorkspaceLayout({
  children,
  params,
}) {
  const { workspaceId } = await params;

  return (
    <WorkspaceGuard workspaceId={workspaceId}>
      {children}
    </WorkspaceGuard>
  );
}