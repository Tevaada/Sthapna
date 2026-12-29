"use client";

import Link from "next/link";
import { Folder, Users, ListTodo, RefreshCw } from "lucide-react";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { entityIdentity } from "@/lib/entityIdentity";
import { canInviteMembers } from "../utils/workspacePermissions";
import WorkspaceInviteCode from "./WorkspaceInviteCode";
import useWorkspaceStatistics from "../hooks/useWorkspaceStatistics";

export default function WorkspaceCard({ view = "grid", workspace, membership }) {
  const list = view === "list";
  const owner = membership.role === "owner";
  const { initials, style } = entityIdentity(workspace.id, workspace.name);
  const { statistics, isLoading, error, refreshStatistics } = useWorkspaceStatistics(workspace.id);
  return (
    <Card style={style} className={`relative min-w-0 overflow-hidden shadow-none hover:border-primary/40 ${list ? "grid grid-cols-[62px_minmax(0,1fr)] @min-[560px]:grid-cols-[78px_minmax(0,1fr)_auto]" : "flex h-full flex-col"}`}>
      <div aria-hidden="true" className={`sth-workspace-cover flex items-center ${list ? "row-span-2 justify-center @min-[560px]:row-span-1" : "min-h-[76px] px-4 sm:min-h-[83px] sm:px-5"}`}>
        <span className="grid size-10 place-items-center rounded-lg bg-[var(--entity-ink)] text-sm font-bold text-white">{initials}</span>
      </div>
      <div className="min-w-0 flex-1 px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 wrap-break-word text-sm font-bold">
            <Link href={`/workspaces/${encodeURIComponent(workspace.id)}/dashboard`}
              aria-label={`Open ${workspace.name}`}
              className="after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary">
              {workspace.name}
            </Link>
          </h2>
          <Badge variant={owner ? "primary" : "outline"}>{owner ? "Owner" : "Member"}</Badge>
        </div>
        {workspace.description && <p className="mt-1 line-clamp-2 wrap-break-word text-xs text-muted">{workspace.description}</p>}
      </div>
      <div aria-busy={isLoading} className={`flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-xs text-muted ${list ? "col-start-2 pt-0 @min-[560px]:col-start-3 @min-[560px]:justify-end @min-[560px]:pt-2.5" : "border-t border-border"}`}>
        {[[Users, statistics?.members ?? workspace.members, "members"], [Folder, statistics?.totalProjects, "projects"], [ListTodo, statistics?.activeTasks, "active tasks"]].map(([Icon, value, label]) => (
          <span key={label} className="inline-flex items-center gap-1"><Icon size={13} aria-hidden="true" />{value ?? "–"} {label}</span>
        ))}
      </div>
      {(error || canInviteMembers(membership)) && (
        <div className="relative z-10 col-span-full border-t border-border px-4 py-2">
          {error && <Button size="sm" variant="outline" icon={RefreshCw} onClick={refreshStatistics}>Retry statistics</Button>}
          {canInviteMembers(membership) && <details className="text-xs"><summary className="w-fit cursor-pointer py-1 font-medium text-primary">Invitation code</summary><WorkspaceInviteCode inviteCode={workspace.inviteCode} /></details>}
        </div>
      )}
    </Card>
  );
}
