"use client";

import { useRef, useId } from "react";

import {
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";

const actionClassName =
  "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors hover:bg-neutral-soft focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50";

export default function TaskActions({
  task,
  isManager = false,
  disabled = false,
  onOpenTask,
  onEditTask,
  onManageAssignees,
  onDeleteTask,
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  if (!isManager || !task) {
    return null;
  }

  function handleAction(action) {
    if (disabled || typeof action !== "function") {
      return;
    }

    menuRef.current?.hidePopover();
    triggerRef.current?.focus();

    action(task.id, triggerRef.current);
  }

  return (
    <div className="shrink-0">
      <button
        ref={triggerRef}
        type="button"
        popoverTarget={menuId}
        data-task-focus={`actions:${task.id}`}
        aria-label={`Actions for ${task.title}`}
        disabled={disabled}
        className="flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-neutral-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <MoreHorizontal
          size={19}
          aria-hidden="true"
        />
      </button>

      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        aria-label="Task actions"
        className="fixed inset-auto m-0 w-52 rounded-lg border border-border bg-surface p-1.5 text-foreground shadow-lg"
        style={{
          positionArea: "bottom span-left",
          positionTryFallbacks:
            "flip-block, flip-inline",
          marginTop: "6px",
        }}
      >
        <button
          type="button"
          disabled={disabled}
          className={actionClassName}
          onClick={() =>
            handleAction(onOpenTask)
          }
        >
          <Eye size={16} aria-hidden="true" />
          View Details
        </button>

        <button
          type="button"
          disabled={disabled}
          className={actionClassName}
          onClick={() =>
            handleAction(onEditTask)
          }
        >
          <Pencil size={16} aria-hidden="true" />
          Edit Task
        </button>

        <button
          type="button"
          aria-haspopup="dialog"
          disabled={
            disabled ||
            typeof onManageAssignees !== "function"
          }
          className={actionClassName}
          onClick={() =>
            handleAction(onManageAssignees)
          }
        >
          <Users size={16} aria-hidden="true" />
          Manage Assignees
        </button>

        <div
          className="my-1 border-t border-border"
          aria-hidden="true"
        />

        <button
          type="button"
          disabled={disabled}
          className={`${actionClassName} text-danger hover:bg-danger-soft`}
          onClick={() =>
            handleAction(onDeleteTask)
          }
        >
          <Trash2 size={16} aria-hidden="true" />
          Delete Task
        </button>
      </div>
    </div>
  );
}