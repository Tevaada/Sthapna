"use client";

import Link from "next/link";
import {
  Pencil,
  Trash2,
  Users,
  CalendarDays,
} from "lucide-react";

import Card, {
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/Card";

import Button from "@/components/ui/Button";
import { entityIdentity } from "@/lib/entityIdentity";
import Badge from "@/components/ui/Badge";
import Progress from "@/components/ui/Progress";
import AvatarGroup from "@/components/ui/AvatarGroup";
import { formatTaskDate } from "@/features/tasks/utils/taskFormatting";

import {
  Dropdown,
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/overlay";

import {
  projectStatusConfig,
} from "@/constants/projectStatus";

export default function ProjectCard({
  project,
  workspaceId,
  view = "grid",
  onEdit,
  onDelete,
  onManageMembers,
}) {
  const status = Object.hasOwn(
    projectStatusConfig,
    project.status
  )
    ? projectStatusConfig[project.status]
    : {
        label: project.status || "Unknown",
        variant: "default",
      };

  const identity = entityIdentity(project.id, project.name);
  const tasksHref = `/workspaces/${workspaceId}/tasks?project=${encodeURIComponent(project.id)}`;
  const members = project.members ?? [];

  // ==========================================
  // PROJECT PROGRESS
  // ==========================================

  const progress = project.progress ?? 0;

  const taskSummary = project.taskSummary;

  const hasTaskSummary =
    Number.isInteger(taskSummary?.total) &&
    Number.isInteger(taskSummary?.completed) &&
    taskSummary.total >= 0 &&
    taskSummary.completed >= 0 &&
    taskSummary.completed <= taskSummary.total;

  // ==========================================
  // PROJECT ACTIONS
  // ==========================================

  const canEdit =
    typeof onEdit === "function";

  const canDelete =
    typeof onDelete === "function";

  const canManageMembers =
    typeof onManageMembers === "function";

  const hasActions =
    canEdit ||
    canDelete ||
    canManageMembers;

  return (
    <Card className={`relative flex h-full min-w-0 flex-col transition-shadow hover:border-primary/35 hover:shadow-md focus-within:border-primary ${view === "list" ? "@min-[700px]:grid @min-[700px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.75fr)] @min-[700px]:items-center" : ""}`}>

      {/* Project header */}

      <CardHeader className="gap-2 px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span style={identity.style} aria-hidden="true" className="sth-entity-tile grid size-9 shrink-0 place-items-center rounded-md text-xs font-bold">{identity.initials}</span>
          <div className="min-w-0 flex-[1_1_8rem] space-y-1"><h3 className="wrap-break-word text-sm font-semibold text-foreground">
          {workspaceId ? (
            <Link
              href={tasksHref}
              aria-label={`View tasks for ${project.name}`}
              className="hover:text-primary after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
            >
              {project.name}
            </Link>
          ) : project.name}
        </h3>

        {project.description && (
          <p className="line-clamp-2 wrap-break-word text-xs leading-relaxed text-muted">
            {project.description}
          </p>
        )}</div>

          <div className="flex items-center gap-2">
            <Badge
              variant={status.variant}
              dot
            >
              {status.label}
            </Badge>

            {hasActions && (
              <Dropdown
                label={`Actions for ${project.name}`}
                className="z-10"
              >
                {canEdit && (
                  <DropdownItem
                    icon={Pencil}
                    onClick={() =>
                      onEdit(project.id)
                    }
                  >
                    Edit Project
                  </DropdownItem>
                )}

                {canManageMembers && (
                  <DropdownItem
                    icon={Users}
                    onClick={() =>
                      onManageMembers(project.id)
                    }
                  >
                    Manage Members
                  </DropdownItem>
                )}

                {canDelete &&
                  (canEdit || canManageMembers) && (
                    <DropdownSeparator />
                  )}

                {canDelete && (
                  <DropdownItem
                    icon={Trash2}
                    variant="danger"
                    onClick={() =>
                      onDelete(project.id)
                    }
                  >
                    Delete Project
                  </DropdownItem>
                )}
              </Dropdown>
            )}
          </div>
        </div>

        {/* Project information */}

      </CardHeader>

      {/* Project progress */}

      <CardContent className="flex-1 px-4 pb-3">
        <div className="space-y-2">
          <Progress
            value={progress}
            label="Progress"
            variant={
              progress >= 100
                ? "success"
                : "primary"
            }
          />

          {hasTaskSummary && (
            <p className="text-xs text-muted">
              {taskSummary.total === 0
                ? "No tasks yet"
                : `${taskSummary.completed} of ${taskSummary.total} tasks completed`}
            </p>
          )}
        </div>
      </CardContent>

      {/* Project members */}

      <CardFooter className="justify-between gap-2 px-4 py-2">
        {project.dueDate && (
          <div className="flex w-full items-center gap-2 text-xs text-muted">
            <CalendarDays size={15} aria-hidden="true" />
            <time dateTime={project.dueDate}>Due {formatTaskDate(project.dueDate)}</time>
          </div>
        )}
        {members.length > 0 ? (
          <AvatarGroup
            members={members}
            max={3}
            size="sm"
          />
        ) : (
          <span className="text-xs text-muted">
            No members assigned
          </span>
        )}

        <span className="text-xs text-muted">
          {members.length}{" "}
          {members.length === 1
            ? "member"
            : "members"}
        </span>
      <div className="relative z-10 flex flex-wrap items-center gap-2">
          {canManageMembers && <Button size="sm" variant="outline" onClick={() => onManageMembers(project.id)}>Members</Button>}
          {workspaceId && <Link href={tasksHref} className="rounded-md border border-border px-2 py-1.5 text-xs font-medium hover:bg-primary-soft">View tasks</Link>}
        </div>
      </CardFooter>
    </Card>
  );
}
