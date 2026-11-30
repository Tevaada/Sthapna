import { notFound } from "next/navigation";

import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";

import { getWorkspaceById } from "@/data/workspaces";

export default async function WorkspaceLayout({
  children,
  params
}) {

  const { workspaceId } = await params;

  const workspace = getWorkspaceById(workspaceId);

  if (!workspace) {
    notFound();
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">

      <Sidebar workspaceId={workspaceId} />

      <div className="flex min-w-0 flex-1 flex-col">

        <Header workspace={workspace} />

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>

      </div>

    </div>
  );
}