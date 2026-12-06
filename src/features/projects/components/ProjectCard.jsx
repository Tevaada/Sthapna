"use client";

import {
  Folder,
  Pencil,
  Trash2,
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

import {
  projectStatusConfig,
} from "@/constants/projectStatus";

export default function ProjectCard({
  project,
  onEdit,
  onDelete,
}) {
  const status =
    projectStatusConfig[project.status] ?? {
      label: project.status || "Unknown",
      variant: "default",
    };

  const members = project.members ?? [];

  const progress = project.progress ?? 0;

  const hasActions =
    typeof onEdit === "function" ||
    typeof onDelete === "function";

  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">

      <CardHeader>

        {/* Project Header */}

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary-soft text-primary">

            <Folder
              size={22}
              aria-hidden="true"
            />

          </div>

          <div className="flex items-center gap-2">

            <Badge
              variant={status.variant}
              dot
            >
              {status.label}
            </Badge>

            {/* Project Actions */}

            {hasActions && (
              <Dropdown
                label={`Actions for ${project.name}`}
              >

                {typeof onEdit === "function" && (
                  <DropdownItem
                    icon={Pencil}
                    onClick={() =>
                      onEdit(project.id)
                    }
                  >
                    Edit Project
                  </DropdownItem>
                )}

                {typeof onEdit === "function" &&
                  typeof onDelete === "function" && (
                    <DropdownSeparator />
                  )}

                {typeof onDelete === "function" && (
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

        {/* Project Information */}

        <h3 className="mt-3 break-words text-lg font-semibold text-foreground">
          {project.name}
        </h3>

        <p className="break-words text-sm leading-relaxed text-muted">
          {project.description ||
            "No description provided."}
        </p>

      </CardHeader>

      {/* Project Progress */}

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

      {/* Project Members */}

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