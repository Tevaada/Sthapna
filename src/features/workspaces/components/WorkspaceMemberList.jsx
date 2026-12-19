import { Users, SearchX } from "lucide-react";

import WorkspaceMemberRow from "./WorkspaceMemberRow";

export default function WorkspaceMemberList({
  members = [],
  currentMembership,
  searchQuery = "",
  onRemove,
  disabled = false,
}) {
  const isSearching = Boolean(
    searchQuery.trim()
  );

  if (members.length === 0) {
    const Icon = isSearching ? SearchX : Users;

    return (
      <div
        className="
          flex min-h-60 flex-col
          items-center justify-center
          rounded-lg border border-dashed
          border-border px-6 py-10 text-center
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

        <h3 className="mt-4 font-semibold text-foreground">
          {isSearching
            ? "No members found"
            : "No workspace members"}
        </h3>

        <p className="mt-2 text-sm text-muted">
          {isSearching
            ? "Try searching with a different name or email."
            : "Workspace members will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Workspace members table"
      tabIndex={0}
      className="
        w-full min-w-0 overflow-x-auto
        rounded-lg border border-border
      "
    >
      <table className="w-full min-w-[760px] text-left">

        <thead className="border-b border-border bg-background">
          <tr>
            <th scope="col" className="px-5 py-3 text-xs font-semibold text-muted">
              MEMBER
            </th>

            <th scope="col" className="px-5 py-3 text-xs font-semibold text-muted">
              ACCOUNT TYPE
            </th>

            <th scope="col" className="px-5 py-3 text-xs font-semibold text-muted">
              WORKSPACE ROLE
            </th>

            <th scope="col" className="px-5 py-3 text-xs font-semibold text-muted">
              JOINED DATE
            </th>

            <th scope="col" className="px-5 py-3 text-right text-xs font-semibold text-muted">
              ACTIONS
            </th>
          </tr>
        </thead>

        <tbody>
          {members.map((member) => (
            <WorkspaceMemberRow
              key={member.id}
              member={member}
              currentMembership={currentMembership}
              onRemove={onRemove}
              disabled={disabled}
            />
          ))}
        </tbody>

      </table>
    </div>
  );
}