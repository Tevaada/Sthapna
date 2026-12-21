"use client";

import { useId } from "react";

import {
  LoaderCircle,
  ChevronDown,
} from "lucide-react";

import {
  TASK_STATUS,
  TASK_STATUS_OPTIONS,
} from "../constants/taskConstants";

const statusStyles = {
  [TASK_STATUS.PENDING]:
    "border-border bg-neutral-soft text-muted",

  [TASK_STATUS.IN_PROGRESS]:
    "border-primary/20 bg-primary-soft text-primary",

  [TASK_STATUS.COMPLETED]:
    "border-success/20 bg-success-soft text-success",
};

const statusDotStyles = {
  [TASK_STATUS.PENDING]: "bg-muted",

  [TASK_STATUS.IN_PROGRESS]: "bg-primary",

  [TASK_STATUS.COMPLETED]: "bg-success",
};

export default function TaskStatusSelect({
  status = TASK_STATUS.PENDING,
  taskId,
  onChange,
  disabled = false,
  isProcessing = false,
  label = "Task status",
  showLabel = false,
  className = "",
}) {
  const selectId = useId();

  const isDisabled =
    disabled ||
    isProcessing ||
    typeof onChange !== "function";

  function handleChange(event) {
    const nextStatus = event.target.value;

    if (
      isDisabled ||
      nextStatus === status ||
      !TASK_STATUS_OPTIONS.some(
        (option) => option.value === nextStatus
      )
    ) {
      return;
    }

    onChange(nextStatus, event.currentTarget);
  }

  return (
    <div className={`min-w-0 ${className}`}>
      <label
        htmlFor={selectId}
        className={
          showLabel
            ? "mb-2 block text-sm font-medium text-foreground"
            : "sr-only"
        }
      >
        {label}
      </label>

      <div className="relative min-w-0">
        <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
          {isProcessing ? (
            <LoaderCircle
              size={14}
              className="animate-spin"
              aria-hidden="true"
            />
          ) : (
            <span
              className={`size-2 rounded-full ${
                statusDotStyles[status] ??
                "bg-muted"
              }`}
              aria-hidden="true"
            />
          )}
        </div>

        <select
          id={selectId}
          data-task-status-focus={taskId}
          value={status}
          onChange={handleChange}
          disabled={isDisabled}
          aria-busy={isProcessing}
          className={`
            w-full min-w-0 appearance-none
            rounded-md border py-2 pl-8 pr-8
            text-xs font-medium
            transition-colors
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-primary
            disabled:cursor-not-allowed
            disabled:opacity-60
            ${
              statusStyles[status] ??
              statusStyles[TASK_STATUS.PENDING]
            }
          `}
        >
          {TASK_STATUS_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-surface text-foreground"
            >
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
