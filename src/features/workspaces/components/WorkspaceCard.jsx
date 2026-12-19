import Link from "next/link";
import WorkspaceInviteCode from "./WorkspaceInviteCode";
import { canInviteMembers } from "../utils/workspacePermissions";

import {
  Layers,
  Users,
  FolderKanban,
  ListTodo,
  ArrowRight,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

export default function WorkspaceCard({
  workspace,
  membership,
}) {
  const isOwner = membership.role === "owner";

  const stats = [
    {
      label: "Members",
      value: workspace.members,
      icon: Users,
    },
    {
      label: "Projects",
      value: workspace.totalProjects,
      icon: FolderKanban,
    },
    {
      label: "Active Tasks",
      value: workspace.activeTasks,
      icon: ListTodo,
    },
  ];

  return (
    <Card
      className="
        flex h-full flex-col p-5
        transition-shadow hover:shadow-md
        sm:p-6
      "
    >
      <div className="flex items-center justify-between gap-3">
        <div
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-primary-soft text-primary
          "
        >
          <Layers size={24} aria-hidden="true" />
        </div>

        <Badge variant={isOwner ? "primary" : "outline"}>
          {isOwner ? "Owner" : "Member"}
        </Badge>
      </div>

      <div className="mt-5 flex-1">
        <h2 className="wrap-break-word text-lg font-semibold text-foreground">
          {workspace.name}
        </h2>

        <p className="mt-2 wrap-break-word text-sm leading-relaxed text-muted">
          {workspace.description || "No description provided."}
        </p>
      </div>

      <div className="my-5 border-t border-border" />

      <div className="grid grid-cols-3 gap-2">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="min-w-0">
            <Icon
              size={16}
              className="mb-2 text-muted"
              aria-hidden="true"
            />

            <p className="text-xl font-semibold text-foreground">
              {value ?? 0}
            </p>

            <p className="mt-1 text-xs text-muted">
              {label}
            </p>
          </div>
        ))}
      </div>
        {canInviteMembers(membership) && (
            <WorkspaceInviteCode
                inviteCode={workspace.inviteCode}
            />
        )}
      <Link
        href={`/workspaces/${workspace.id}/dashboard`}
        className="
          mt-6 flex items-center justify-between
          rounded-lg bg-neutral-soft px-4 py-3
          text-sm font-medium text-foreground
          transition-colors
          hover:bg-primary-soft hover:text-primary
        "
      >
        Open Workspace

        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </Card>
  );
}