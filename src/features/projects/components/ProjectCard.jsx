"use client";

import {
  Folder,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";

import Card, {
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/Card";

import Badge from "@/components/ui/Badge";
import Progress from "@/components/ui/Progress";
import AvatarGroup from "@/components/ui/AvatarGroup";

import {
  Dropdown,
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/overlay";

import { projectStatusConfig } from "@/constants/projectStatus";

export default function ProjectCard({
  project,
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

  const members = project.members ?? [];
  const progress = project.progress ?? 0;

  const canEdit = typeof onEdit === "function";

  const canDelete = typeof onDelete === "function";

  const canManageMembers =
    typeof onManageMembers === "function";

  const hasActions =
    canEdit || canDelete || canManageMembers;

  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Folder
              size={22}
              aria-hidden="true"
            />
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={status.variant} dot>
              {status.label}
            </Badge>

            {hasActions && (
              <Dropdown
                label={`Actions for ${project.name}`}
              >
                {canEdit && (
                  <DropdownItem
                    icon={Pencil}
                    onClick={() => onEdit(project.id)}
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

        <h3 className="mt-3 break-words text-lg font-semibold text-foreground">
          {project.name}
        </h3>

        <p className="break-words text-sm leading-relaxed text-muted">
          {project.description ||
            "No description provided."}
        </p>
      </CardHeader>

      <CardContent className="flex-1">
        <Progress
          value={progress}
          label="Project Progress"
          variant={
            progress >= 100
              ? "success"
              : "primary"
          }
        />
      </CardContent>

      <CardFooter className="justify-between">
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
      </CardFooter>
    </Card>
  );
}