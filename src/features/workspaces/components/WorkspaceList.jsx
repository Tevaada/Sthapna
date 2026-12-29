import { Layers, SearchX } from "lucide-react";

import WorkspaceCard from "./WorkspaceCard";

export default function WorkspaceList({
  view = "grid",
  workspaces,
  searchQuery,
  canCreate = false,
}) {
  if (workspaces.length === 0) {
    const isSearching = Boolean(searchQuery.trim());

    const Icon = isSearching ? SearchX : Layers;

    return (
      <div
        className="
          flex min-h-72 flex-col
          items-center justify-center
          rounded-xl border border-dashed
          border-border bg-surface
          px-6 py-12 text-center
        "
      >
        <div
          className="
            flex h-14 w-14 items-center
            justify-center rounded-xl
            bg-neutral-soft text-muted
          "
        >
          <Icon size={28} aria-hidden="true" />
        </div>

        <h2 className="mt-5 text-lg font-semibold text-foreground">
          {isSearching
            ? "No workspaces found"
            : "No workspaces yet"}
        </h2>

        <p className="mt-2 max-w-sm text-sm text-muted">
          {isSearching
            ? "Try searching with a different workspace name or description."
            : canCreate
              ? "Create a workspace for your team or join with an invitation code."
              : "Ask your workspace owner for an invitation code, then select Join Workspace."}
        </p>
      </div>
    );
  }

  return (
    <div className={view === "list" ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 gap-5 @min-[540px]:grid-cols-2 @min-[920px]:grid-cols-3"}>
      {workspaces.map(({ workspace, membership }) => (
        <WorkspaceCard
          key={workspace.id}
          view={view}
          workspace={workspace}
          membership={membership}
        />
      ))}
    </div>
  );
}
