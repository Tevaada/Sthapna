import { notFound } from "next/navigation";

import WorkspaceShell from "@/components/layout/WorkspaceShell";

import { getWorkspaceById } from "@/data/workspaces";

export default async function WorkspaceLayout({
  children,
  params,
}) {
  const { workspaceId } = await params;

  const workspace = getWorkspaceById(workspaceId);

  if (!workspace) {
    notFound();
  }

  return (
    <WorkspaceShell workspace={workspace}>
      {children}
    </WorkspaceShell>
  );
}