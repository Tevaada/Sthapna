"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { useTasks } from "../context/TaskProvider";
import useAcademicAccess from "../hooks/useAcademicAccess";
import { academicHref } from "../utils/academicWorkflow";
import { formatTaskDate } from "../utils/taskFormatting";
import TaskSubmissionSection from "./TaskSubmissionSection";

export default function AcademicWorkDetails({ workspaceId, taskId, submissionId }) {
  const review = submissionId !== undefined;
  const { canAccessAssignments, canAccessReviews } = useAcademicAccess(workspaceId);
  const { tasks, isLoading, error, refreshTasks } = useTasks();
  const params = useSearchParams();
  const allowed = review ? canAccessReviews : canAccessAssignments;
  const task = allowed ? tasks.find((item) =>
    item.id === taskId && item.workspaceId === workspaceId
  ) : undefined;
  const back = academicHref(`/workspaces/${workspaceId}/${review ? "review" : "assignments"}`, {
    category: params.get("category"),
    project: params.get("project"),
    q: params.get("q"),
  });

  return (
    <PageContainer>
      <div className="mx-auto min-w-0 max-w-4xl space-y-4">
        <Link href={back} className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-sm font-medium text-primary hover:bg-primary-soft">
          <ArrowLeft size={17} aria-hidden="true" />
          {review ? "Back to reviews" : "Back to assignments"}
        </Link>

        {allowed && error ? (
          <Card role="alert" className="flex flex-wrap items-center justify-between gap-3 p-card text-sm">
            <p>Unable to load task details.</p>
            <Button variant="outline" size="sm" onClick={refreshTasks}>Try Again</Button>
          </Card>
        ) : !allowed || (!task && !isLoading) ? (
          <Card role="status" className="p-card text-sm">This {review ? "submission" : "assignment"} is unavailable.</Card>
        ) : (
          <>
            {task && (
              <div className="min-w-0 space-y-3">
                <p className="wrap-break-word text-sm text-muted">{task.projectName}</p>
                <h2 className="wrap-break-word text-2xl font-bold tracking-tight">{task.title}</h2>
                <p className="flex items-center gap-2 text-sm text-muted">
                  <CalendarDays size={17} aria-hidden="true" />
                  {task.dueDate ? <time dateTime={task.dueDate}>Due {formatTaskDate(task.dueDate)}</time> : "No due date"}
                </p>
                {task.description && (
                  <Card className="space-y-1 p-4">
                    <h3 className="text-sm font-semibold">Instructions</h3>
                    <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">{task.description}</p>
                  </Card>
                )}
              </div>
            )}

            <TaskSubmissionSection taskId={taskId} mode={review ? "review" : "assignment"} submissionId={submissionId} />
          </>
        )}
      </div>
    </PageContainer>
  );
}
