"use client";

import Sidebar from "./Sidebar";
import Header from "./Header";

export default function WorkspaceShell({
  workspace,
  children,
}) {
  return (
    <div
      className="
        flex
        h-dvh
        w-full
        overflow-hidden
        bg-background
      "
    >

      {/* Desktop and Tablet Sidebar */}

      <aside className="hidden shrink-0 md:flex">
        <Sidebar workspaceId={workspace.id} />
      </aside>

      {/* Main Application Area */}

      <div className="flex min-w-0 flex-1 flex-col">

        {/* Application Header */}

        <Header workspace={workspace} />

        {/* Dynamic Page Content */}

        <main
          id="workspace-content"
          className="
            min-h-0
            min-w-0
            flex-1
            overflow-y-auto
          "
        >
          {children}
        </main>

      </div>

    </div>
  );
}