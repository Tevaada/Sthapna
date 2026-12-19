import { Layers, SearchX } from "lucide-react";

import WorkspaceCard from "./WorkspaceCard";

export default function WorkspaceList({
  workspaces,
  searchQuery,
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
            : "Join a workspace to start collaborating with your team."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {workspaces.map(({ workspace, membership }) => (
        <WorkspaceCard
          key={workspace.id}
          workspace={workspace}
          membership={membership}
        />
      ))}
    </div>
  );
}