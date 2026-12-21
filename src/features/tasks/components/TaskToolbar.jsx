
"use client";

import {
  Search,
  Columns3,
  List,
  X,
} from "lucide-react";

import Button from "@/components/ui/Button";

import {
  TASK_PRIORITY_OPTIONS,
} from "../constants/taskConstants";
import { TASK_DEADLINE } from "../utils/taskDeadline";

const deadlineOptions = [
  { value: "all", label: "All Deadlines" },
  { value: TASK_DEADLINE.OVERDUE, label: "Overdue" },
  { value: TASK_DEADLINE.DUE_TODAY, label: "Due Today" },
  { value: TASK_DEADLINE.DUE_SOON, label: "Due Soon" },
  { value: TASK_DEADLINE.UPCOMING, label: "Upcoming" },
  { value: TASK_DEADLINE.NO_DEADLINE, label: "No Deadline" },
];

const fieldClassName =
  "h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function TaskToolbar({
  search,
  projectFilter,
  priorityFilter,
  deadlineFilter,
  view,
  projects,
  totalCount,
  filteredCount,
  onSearchChange,
  onProjectChange,
  onPriorityChange,
  onDeadlineChange,
  onViewChange,
  onClearFilters,
}) {
  const hasFilters =
    search.trim() !== "" ||
    projectFilter !== "all" ||
    priorityFilter !== "all" ||
    deadlineFilter !== "all";

  return (
    <section
      aria-label="Task search and filters"
      className="@container min-w-0 space-y-3"
    >
      <div className="flex min-w-0 flex-col gap-3 @min-[1000px]:flex-row @min-[1000px]:items-center">

        {/* Search tasks */}

        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks..."
            value={search}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
            className={`${fieldClassName} pl-10`}
          />
        </div>

        {/* Project, priority and deadline filters */}

        <div className="grid min-w-0 grid-cols-1 gap-3 @min-[480px]:grid-cols-3">

          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(event) =>
              onProjectChange(event.target.value)
            }
            className={`${fieldClassName} @min-[1000px]:w-48`}
          >
            <option value="all">
              All projects
            </option>

            {projects.map((project) => (
              <option
                key={project.id}
                value={project.id}
              >
                {project.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(event) =>
              onPriorityChange(event.target.value)
            }
            className={`${fieldClassName} @min-[1000px]:w-48`}
          >
            <option value="all">
              All priorities
            </option>

            {TASK_PRIORITY_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by deadline"
            value={deadlineFilter}
            onChange={(event) => onDeadlineChange(event.target.value)}
            className={`${fieldClassName} @min-[1000px]:w-48`}
          >
            {deadlineOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* View controls */}

        <div
          role="group"
          aria-label="Task view"
          className="inline-flex shrink-0 self-start rounded-lg border border-border bg-surface p-1"
        >
          <button
            type="button"
            aria-label="Board view"
            aria-pressed={view === "board"}
            onClick={() => onViewChange("board")}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
              view === "board"
                ? "bg-primary-soft text-primary"
                : "text-muted hover:bg-neutral-soft"
            }`}
          >
            <Columns3
              size={16}
              aria-hidden="true"
            />
            Board
          </button>

          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === "list"}
            onClick={() => onViewChange("list")}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
              view === "list"
                ? "bg-primary-soft text-primary"
                : "text-muted hover:bg-neutral-soft"
            }`}
          >
            <List
              size={16}
              aria-hidden="true"
            />
            List
          </button>
        </div>
      </div>

      {/* Filter results */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          aria-live="polite"
          className="text-sm text-muted"
        >
          Showing {filteredCount} of {totalCount} tasks
        </p>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            icon={X}
            onClick={onClearFilters}
          >
            Clear filters
          </Button>
        )}
      </div>
    </section>
  );
}
