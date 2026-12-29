"use client";

import { useAuth } from "@/features/auth/context/AuthProvider";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, ClipboardCheck, TriangleAlert } from "lucide-react";

import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import useTaskSubmissionOverview from "@/features/tasks/hooks/useTaskSubmissionOverview";
import { academicHref, getAssignmentCategory } from "@/features/tasks/utils/academicWorkflow";
import { calculateTaskDeadlineStatistics, TASK_DEADLINE } from "@/features/tasks/utils/taskDeadline";

function Metric({ href, label, value, icon: Icon, tone }) {
  return (
    <Link href={href} className="min-w-0 rounded-lg focus-visible:outline-primary">
      <Card className="flex h-full min-w-0 items-center gap-3 p-4 transition-colors hover:border-primary/40">
        <div className="flex items-center justify-between gap-2">
          <span className={`grid size-9 shrink-0 place-items-center rounded-md ${tone}`}>
            <Icon size={18} aria-hidden="true" />
          </span>

        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
          <p className="text-sm font-medium text-foreground">{label}</p>
        </div>
      </Card>
    </Link>
  );
}

export default function DashboardWorkSummary({ dashboard, deadlineToday }) {
  const { user } = useAuth();
  const { entries, unavailable, retry } = useTaskSubmissionOverview();
  const { isManager, workspaceId } = dashboard;
  const workspaceHref = `/workspaces/${workspaceId}`;
  const tasksHref = `${workspaceHref}/tasks`;
  const workHref = `${workspaceHref}/${isManager ? "review" : "assignments"}`;
  const pendingHref = academicHref(workHref, { category: "pending" });
  const attention = entries?.flatMap(({ task, response }) => {
    if (isManager) {
      return response.submissions.filter((submission) => submission.canReview)
        .map((submission) => ({ task, submission }));
    }
    const latest = response.submissions[0];
    return response.canSubmit && getAssignmentCategory(task, latest, deadlineToday) === "pending"
      ? [{ task, submission: latest }]
      : [];
  }).sort((a, b) => b.submission.submittedAt.localeCompare(a.submission.submittedAt));
  const counts = calculateTaskDeadlineStatistics(dashboard.tasks, deadlineToday);
  const countAssignments = (category) => entries?.filter(({ task, response }) =>
    response.canSubmit && getAssignmentCategory(task, response.submissions[0], deadlineToday) === category
  ).length;
  const statusValue = unavailable ? "—" : "…";

  return (
    <section aria-labelledby="task-overview-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-primary/10 bg-primary-soft px-5 py-4">
        <h2 id="task-overview-title" className="text-xl font-bold">Hi, {user?.fullName?.trim().split(/\s+/)[0]}.</h2>
        <Link href={isManager ? pendingHref : workHref} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">
          {isManager ? "Review submissions" : "View assignments"}
        </Link>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-3 @min-[450px]:grid-cols-3">
        <Metric
          href={pendingHref}
          label={isManager ? "Needs review" : "Pending review"}
          value={attention?.length ?? statusValue}
          icon={ClipboardCheck}
          tone="bg-primary-soft text-primary"
        />
        <Metric
          href={isManager ? "#dashboard-deadlines-title" : academicHref(workHref, { category: "upcoming" })}
          label={isManager ? "Due soon" : "Upcoming assignments"}
          value={isManager ? counts[TASK_DEADLINE.DUE_SOON] : countAssignments("upcoming") ?? statusValue}
          icon={CalendarClock}
          tone="bg-info-soft text-info"
        />
        <Metric
          href={isManager ? `${tasksHref}?deadline=${TASK_DEADLINE.OVERDUE}` : academicHref(workHref, { category: "overdue" })}
          label="Past-due tasks"
          value={isManager ? counts[TASK_DEADLINE.OVERDUE] : countAssignments("overdue") ?? statusValue}
          icon={TriangleAlert}
          tone="bg-danger-soft text-danger"
        />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h3 id="dashboard-submission-attention" className="font-semibold">
            {isManager ? "Submissions awaiting your review" : "Awaiting feedback"}
          </h3>
          <Link href={pendingHref} className="text-sm font-medium text-primary hover:underline">{isManager ? "View review queue" : "View pending assignments"}</Link>
        </div>
        {unavailable ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <p>Unable to load submission status.</p>
            <Button size="sm" variant="outline" onClick={retry}>Try Again</Button>
          </div>
        ) : !attention ? (
          <p role="status" className="p-4 text-sm text-muted">Loading submission status…</p>
        ) : attention.length === 0 ? (
          <p className="p-4 text-sm text-muted">No submissions awaiting review.</p>
        ) : (
          <ul className="divide-y divide-border">
            {attention.slice(0, 4).map(({ task, submission }) => (
              <li key={submission.id}>
                <Link href={academicHref(`${workHref}/${encodeURIComponent(task.id)}${isManager ? `/${encodeURIComponent(submission.id)}` : ""}`, { category: "pending" })} className="flex min-w-0 items-center justify-between gap-3 px-4 py-3 hover:bg-primary-soft focus-visible:outline-offset-[-2px]">
                  <span className="min-w-0">
                    <span className="block wrap-break-word text-sm font-semibold">{task.title}</span>
                    <span className="block wrap-break-word text-xs text-muted">
                      {isManager ? submission.submitter.name : task.projectName} · Attempt {submission.attempt}
                    </span>
                  </span>
                  <ArrowUpRight size={16} className="shrink-0 text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
