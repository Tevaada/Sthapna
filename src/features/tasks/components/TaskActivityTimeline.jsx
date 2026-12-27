"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  History,
  LoaderCircle,
  CircleAlert,
  PlusCircle,
  Pencil,
  RefreshCw,
  Flag,
  CalendarClock,
  UserPlus,
  UserMinus,
  Send,
  ClipboardCheck,
} from "lucide-react";

import Button from "@/components/ui/Button";

import { useTasks } from "../context/TaskProvider";

import {
  TASK_ACTIVITY_TYPE,
  TASK_ACTIVITY_CONFIG,
  TASK_ACTIVITY_DEFAULTS,
} from "../constants/taskActivityConstants";

import {
  formatTaskDate,
} from "../utils/taskFormatting";

const ACTIVITY_ICONS = {
  [TASK_ACTIVITY_TYPE.CREATED]: PlusCircle,
  [TASK_ACTIVITY_TYPE.UPDATED]: Pencil,
  [TASK_ACTIVITY_TYPE.STATUS_CHANGED]: RefreshCw,
  [TASK_ACTIVITY_TYPE.PRIORITY_CHANGED]: Flag,
  [TASK_ACTIVITY_TYPE.DEADLINE_CHANGED]: CalendarClock,
  [TASK_ACTIVITY_TYPE.ASSIGNEE_ADDED]: UserPlus,
  [TASK_ACTIVITY_TYPE.ASSIGNEE_REMOVED]: UserMinus,
  [TASK_ACTIVITY_TYPE.SUBMISSION_CREATED]: Send,
  [TASK_ACTIVITY_TYPE.SUBMISSION_REVIEWED]: ClipboardCheck,
};

const FIELD_LABELS = {
  title: "Title",
  description: "Description",
  status: "Status",
  priority: "Priority",
  startDate: "Start date",
  dueDate: "Due date",
  assigneeId: "Assigned member",
};

function formatActivityTimestamp(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatChangeValue(field, value, user) {
  if (value === null || value === "") {
    return "Not set";
  }

  if (field === "assigneeId") {
    return user?.name ?? "Unknown user";
  }

  if (field === "startDate" || field === "dueDate") {
    return formatTaskDate(value);
  }

  return String(value);
}

function ActivityChange({ change }) {
  return (
    <div className="min-w-0 space-y-1 rounded-md bg-neutral-soft p-3 text-xs">
      <p className="font-medium text-foreground">
        {FIELD_LABELS[change.field] ?? change.field}
      </p>

      <p className="whitespace-pre-wrap wrap-break-word text-muted">
        <span className="font-medium">From: </span>
        {formatChangeValue(
          change.field,
          change.previousValue,
          change.previousUser
        )}
      </p>

      <p className="whitespace-pre-wrap wrap-break-word text-foreground">
        <span className="font-medium">To: </span>
        {formatChangeValue(
          change.field,
          change.newValue,
          change.newUser
        )}
      </p>
    </div>
  );
}

function ActivityItem({ activity }) {
  const Icon =
    ACTIVITY_ICONS[activity.type] ?? History;

  const config =
    TASK_ACTIVITY_CONFIG[activity.type];

  return (
    <li className="relative flex min-w-0 gap-3 pb-6 last:pb-0">
      <div
        className="absolute top-9 bottom-0 left-[17px] w-px bg-border"
        aria-hidden="true"
      />

      <div className="relative flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-neutral-soft">
        <Icon
          size={16}
          className="text-primary"
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="wrap-break-word text-sm font-semibold text-foreground">
            {config?.label ?? "Task activity"}
          </p>

          <p className="wrap-break-word text-xs text-muted">
            {activity.actor?.name ?? "Unknown user"}
          </p>

          <time
            dateTime={activity.createdAt}
            className="text-xs text-muted"
          >
            {formatActivityTimestamp(
              activity.createdAt
            )}
          </time>
        </div>

        {activity.changes.length > 0 && (
          <div className="space-y-2">
            {activity.changes.map((change) => (
              <ActivityChange
                key={change.field}
                change={change}
              />
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

function ActivityTimelineContent({
  taskId,
  tasks,
  getTaskActivities,
}) {
  const [result, setResult] = useState(null);

  const [retryCount, setRetryCount] =
    useState(0);

  const [visibleCount, setVisibleCount] =
    useState(TASK_ACTIVITY_DEFAULTS.PAGE_SIZE);

  useEffect(() => {
    let active = true;

    const timeoutId = setTimeout(async () => {
      try {
        const activities = await getTaskActivities(
          taskId
        );

        if (!active) return;

        setResult({
          tasks,
          retryCount,
          activities,
          error: "",
        });
      } catch {
        if (!active) return;

        setResult({
          tasks,
          retryCount,
          activities: [],
          error: "Unable to load activity history.",
        });
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [
    taskId,
    tasks,
    retryCount,
    getTaskActivities,
  ]);

  const isCurrent =
    result?.tasks === tasks &&
    result?.retryCount === retryCount;

  const isLoading = !isCurrent;

  const error = isCurrent ? result.error : "";

  const activities = isCurrent
    ? result.activities
    : [];

  return (
    <section className="min-w-0 space-y-4 border-t border-border pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <History size={18} aria-hidden="true" />
          Activity History
        </h4>

        {!isLoading && !error && (
          <span className="text-xs text-muted">
            {activities.length} activities
          </span>
        )}
      </div>

      {isLoading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 py-6 text-sm text-muted"
        >
          <LoaderCircle
            size={18}
            className="animate-spin text-primary"
            aria-hidden="true"
          />

          Loading activity history...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="space-y-3 rounded-lg border border-border p-4 text-center"
        >
          <CircleAlert
            size={24}
            className="mx-auto text-danger"
            aria-hidden="true"
          />

          <p className="text-sm text-muted">
            {error}
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setRetryCount((count) => count + 1)
            }
          >
            Try Again
          </Button>
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <History
            size={24}
            className="mx-auto mb-2 text-muted"
            aria-hidden="true"
          />

          <p className="text-sm text-muted">
            No activity recorded yet.
          </p>

          <p className="mt-1 text-xs text-muted">
            Future task changes will appear here.
          </p>
        </div>
      ) : (
        <>
          <ol className="min-w-0">
            {activities
              .slice(0, visibleCount)
              .map((activity) => (
                <ActivityItem
                  key={activity.id}
                  activity={activity}
                />
              ))}
          </ol>

          {visibleCount < activities.length && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setVisibleCount(
                    (count) =>
                      count +
                      TASK_ACTIVITY_DEFAULTS.PAGE_SIZE
                  )
                }
              >
                Load More Activities
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default function TaskActivityTimeline({
  taskId,
}) {
  const {
    scopeKey,
    tasks,
    isLoading,
    error,
    getTaskActivities,
  } = useTasks();

  if (
    !scopeKey ||
    isLoading ||
    error ||
    !tasks.some((task) => task.id === taskId)
  ) {
    return null;
  }

  return (
    <ActivityTimelineContent
      key={JSON.stringify([scopeKey, taskId])}
      taskId={taskId}
      tasks={tasks}
      getTaskActivities={getTaskActivities}
    />
  );
}
