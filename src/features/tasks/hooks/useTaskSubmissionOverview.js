"use client";

import { useMemo } from "react";
import { useSchedule } from "@/features/schedule/ScheduleProvider";
import { useTasks } from "../context/TaskProvider";

export default function useTaskSubmissionOverview(enabled = true) {
  const { scopeKey, workspaceId, tasks, isLoading, error, refreshTasks } = useTasks();
  const { entries: schedule, error: scheduleError, retry: refreshSchedule } = useSchedule();

  const entries = useMemo(() => {
    if (!enabled || !scopeKey || isLoading || error || !schedule) return null;

    const visible = new Map(schedule.filter((entry) => entry.workspace.id === workspaceId)
      .map((entry) => [entry.task.id, entry]));

    return tasks.flatMap((task) => {
      const entry = visible.get(task.id);
      if (!entry) return [];

      return [{
        task,
        response: {
          canSubmit: Boolean(entry.assignment),
          canReview: entry.canReview,
          submissions: entry.submissions,
        },
      }];
    });
  }, [enabled, scopeKey, workspaceId, tasks, isLoading, error, schedule]);

  return {
    entries,
    unavailable: Boolean(enabled && (error || scheduleError)),
    retry() {
      if (error) void refreshTasks();
      refreshSchedule();
    },
  };
}
