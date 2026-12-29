"use client";

import TaskActivityTimeline from "./TaskActivityTimeline";
import Link from "next/link";

import {
  Folder,
  CalendarDays,
  CalendarClock,
  Users,
  LoaderCircle,
  CircleAlert,
  Pencil,
  Trash2,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

import { Modal } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/context/AuthProvider";
import useAcademicAccess from "../hooks/useAcademicAccess";
import { academicHref } from "../utils/academicWorkflow";

import {
  TASK_STATUS_CONFIG,
  TASK_PRIORITY_CONFIG,
} from "../constants/taskConstants";

import { formatTaskDate } from "../utils/taskFormatting";

import TaskAssignees from "./TaskAssignees";
import TaskDeadlineBadge from "./TaskDeadlineBadge";
import TaskStatusSelect from "./TaskStatusSelect";

// ==========================================
// DATE INFORMATION
// ==========================================

function DateInformation({
  label,
  date,
  icon: Icon,
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border p-4">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Icon size={17} aria-hidden="true" />
        <span>{label}</span>
      </div>

      <p className="mt-2 text-sm font-medium text-foreground">
        {date ? formatTaskDate(date) : "Not set"}
      </p>
    </div>
  );
}

// ==========================================
// TASK DETAILS MODAL
// ==========================================

export default function TaskDetailsModal({
  open,
  task,
  selectedTaskId,
  deadlineToday,
  isLoading = false,
  error = "",
  isManager = false,
  canEdit = false,
  canDelete = false,
  canManageAssignees = false,
  statusDisabled = false,
  processingTaskId = null,
  onStatusChange,
  onManageAssignees,
  onEdit,
  onDelete,
  onClose,
}) {
  const assignees = task?.assignees ?? [];
  const { user } = useAuth();
  const { canAccessAssignments, canAccessReviews } = useAcademicAccess(task?.workspaceId);
  const showAssignment = canAccessAssignments && assignees.some((member) => member.id === user.id);

  const showManagementActions =
    isManager &&
    Boolean(task) &&
    !isLoading &&
    !error;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Task Details"
      size="lg"
      dismissalLocked={processingTaskId !== null}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">

          {/* Delete action */}

          {showManagementActions && (
            <Button
              variant="danger"
              icon={Trash2}
              disabled={!canDelete}
              onClick={() => onDelete(task.id)}
            >
              Delete Task
            </Button>
          )}

          {/* Close and edit actions */}

          <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
            <Button
              variant="outline"
              disabled={processingTaskId !== null}
              onClick={onClose}
            >
              Close
            </Button>

            {showManagementActions && (
              <Button
                icon={Pencil}
                disabled={!canEdit}
                onClick={() => onEdit(task.id)}
              >
                Edit Task
              </Button>
            )}
          </div>
        </div>
      }
    >
      {isLoading ? (
        <div
          role="status"
          className="flex flex-col items-center gap-3 py-10"
        >
          <LoaderCircle
            size={28}
            className="animate-spin text-primary"
            aria-hidden="true"
          />

          <p className="text-sm text-muted">
            Loading task details...
          </p>
        </div>
      ) : error || !task ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 py-10 text-center"
        >
          <CircleAlert
            size={28}
            className="text-danger"
            aria-hidden="true"
          />

          <h3 className="font-semibold text-foreground">
            Task unavailable
          </h3>

          <p className="text-sm text-muted">
            The task could not be loaded or
            is no longer accessible.
          </p>
        </div>
      ) : (
        <div className="min-w-0 space-y-6">

          {/* Project and task information */}

          <div className="space-y-3">
            <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
              <Folder
                size={17}
                className="shrink-0"
                aria-hidden="true"
              />

              <span className="min-w-0 wrap-break-word">
                {task.projectName}
              </span>
            </div>

            <h3 className="wrap-break-word text-2xl font-bold tracking-tight text-foreground">
              {task.title}
            </h3>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-neutral-soft p-3">
              {typeof onStatusChange === "function" ? (
                <TaskStatusSelect
                  taskId={task.id}
                  status={task.status}
                  label={`Status for ${task.title}`}
                  disabled={statusDisabled}
                  isProcessing={processingTaskId === task.id}
                  onChange={(status, trigger) =>
                    onStatusChange(task.id, status, trigger)
                  }
                />
              ) : (
                <Badge
                  variant={
                    TASK_STATUS_CONFIG[task.status]?.variant ??
                    "default"
                  }
                >
                  {task.status}
                </Badge>
              )}

              <Badge
                variant={
                  TASK_PRIORITY_CONFIG[task.priority]?.variant ??
                  "default"
                }
              >
                {task.priority} Priority
              </Badge>
              <TaskDeadlineBadge task={task} today={deadlineToday} />
            </div>
          </div>

          {/* Description */}

          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-foreground">
              Description
            </h4>

            <div className="rounded-lg bg-neutral-soft p-4">
              <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-muted">
                {task.description ||
                  "No description provided."}
              </p>
            </div>
          </section>

          {/* Task dates */}

          <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <DateInformation
              label="Start date"
              date={task.startDate}
              icon={CalendarDays}
            />

            <DateInformation
              label="Due date"
              date={task.dueDate}
              icon={CalendarClock}
            />
          </section>

          {/* Assigned members */}

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-foreground">
                Assigned members ({assignees.length})
              </h4>

              {showManagementActions && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Users}
                  disabled={
                    !canManageAssignees ||
                    typeof onManageAssignees !== "function"
                  }
                  onClick={() =>
                    onManageAssignees(task.id)
                  }
                >
                  Manage Assignees
                </Button>
              )}
            </div>

            {assignees.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-6 text-center">
                <Users
                  size={24}
                  className="text-muted"
                  aria-hidden="true"
                />

                <p className="text-sm text-muted">
                  No members assigned to this task.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {assignees.map((member) => (
                  <li
                    key={member.id}
                    className="flex min-w-0 items-center gap-3 p-3"
                  >
                    <TaskAssignees
                      assignees={[member]}
                    />

                    <div className="min-w-0">
                      <p className="wrap-break-word text-sm font-medium text-foreground">
                        {member.name}
                      </p>

                      <p className="text-xs text-muted">
                        Assigned member
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      {open && selectedTaskId && (
        <div className="mt-6 min-w-0 space-y-6">
          {task && !isLoading && !error && (showAssignment || canAccessReviews) && (
            <Link
              className="inline-flex min-h-10 items-center rounded-md px-2 text-sm font-medium text-primary hover:bg-primary-soft"
              href={showAssignment
                ? `/workspaces/${task.workspaceId}/assignments/${encodeURIComponent(task.id)}`
                : academicHref(`/workspaces/${task.workspaceId}/review`, {
                    project: task.projectId,
                    q: task.title,
                  })}
            >
              {showAssignment ? "Open assignment" : "View submission reviews"}
            </Link>
          )}

          <TaskActivityTimeline
            key={`activities-${selectedTaskId}`}
            taskId={selectedTaskId}
          />
        </div>
      )}
    </Modal>
  );
}
