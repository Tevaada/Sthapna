"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, ClipboardList, CalendarDays, Search } from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import useAcademicAccess from "../hooks/useAcademicAccess";
import useTaskDeadlineDate from "../hooks/useTaskDeadlineDate";
import useTaskSubmissionOverview from "../hooks/useTaskSubmissionOverview";
import { formatTaskDate } from "../utils/taskFormatting";
import {
  academicHref, ASSIGNMENT_CATEGORIES, REVIEW_CATEGORIES,
  getAssignmentCategory, getReviewCategory,
} from "../utils/academicWorkflow";

const variants = {
  upcoming: "primary",
  overdue: "danger",
  pending: "info",
  revision: "warning",
  approved: "success",
  completed: "success",
};

export default function AcademicWorkList({ workspaceId, review = false }) {
  const { canAccessAssignments, canAccessReviews } = useAcademicAccess(workspaceId);
  const allowed = review ? canAccessReviews : canAccessAssignments;
  const params = useSearchParams();
  const category = params.get("category");
  const project = params.get("project") || "all";
  const query = params.get("q") || "";

  return (
    <PageContainer>
      {allowed ? (
        <WorkList
          key={JSON.stringify([workspaceId, review, query, project])}
          workspaceId={workspaceId}
          review={review}
          category={category}
          initialProject={project}
          initialQuery={query}
        />
      ) : (
        <Card className="p-card text-sm" role="status">
          {review ? "Reviews are available to the workspace owner." : "Assignments are available to assigned workspace members."}
        </Card>
      )}
    </PageContainer>
  );
}

function WorkList({ workspaceId, review, category, initialProject, initialQuery }) {
  const today = useTaskDeadlineDate();
  const { entries, unavailable, retry } = useTaskSubmissionOverview();
  const [query, setQuery] = useState(initialQuery);
  const [project, setProject] = useState(initialProject);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const focusedRowRef = useRef(null);
  const restoreRowRef = useRef(null);
  const base = `/workspaces/${workspaceId}/${review ? "review" : "assignments"}`;
  const categories = review ? REVIEW_CATEGORIES : ASSIGNMENT_CATEGORIES;
  const activeCategory = categories.some(([key]) => key === category) ? category : categories[0][0];
  const rows = entries?.flatMap(({ task, response }) => {
    if (review) {
      return response.canReview ? response.submissions.map((submission) => ({
        id: submission.id, task, submission, category: getReviewCategory(submission),
      })) : [];
    }
    if (!response.canSubmit) return [];
    const latest = response.submissions[0];
    return [{ id: task.id, task, submission: latest, category: getAssignmentCategory(task, latest, today) }];
  });
  const projects = [...new Map(rows?.map(({ task }) => [task.projectId, task.projectName])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1]));
  const activeProject = projects.some(([id]) => id === project) ? project : "all";
  const term = query.trim().toLowerCase();
  const matches = rows?.filter(({ task, submission }) =>
    (activeProject === "all" || activeProject === task.projectId) &&
    [task.title, task.projectName, review ? submission?.submitter?.name : ""]
      .some((value) => value?.toLowerCase().includes(term))
  );
  const visible = matches?.filter((row) => row.category === activeCategory).sort((a, b) => (
    review
      ? b.submission.submittedAt.localeCompare(a.submission.submittedAt)
      : (a.task.dueDate ?? "9999").localeCompare(b.task.dueDate ?? "9999")
  ));
  const filters = { category: activeCategory, project: activeProject, q: query };

  useLayoutEffect(() => {
    const focusedRow = focusedRowRef.current;
    if (focusedRow && !focusedRow.isConnected) {
      focusedRowRef.current = null;
      if (document.activeElement === document.body) {
        restoreRowRef.current = visible ? null : focusedRow.dataset.workId;
        searchRef.current?.focus({ preventScroll: true });
      }
    }

    if (!visible && !unavailable) return;

    const id = restoreRowRef.current;
    restoreRowRef.current = null;
    if (id && document.activeElement === searchRef.current) {
      const row = Array.from(listRef.current?.querySelectorAll("[data-work-id]") ?? [])
        .find((link) => link.dataset.workId === id);
      row?.focus({ preventScroll: true });
    }
  }, [visible, unavailable]);

  function cancelRowRestoration() {
    restoreRowRef.current = null;
  }

  return (
    <div className="min-w-0 space-y-4">
      <nav aria-label={review ? "Review status" : "Assignment status"} className="flex min-w-0 flex-wrap gap-1 border-b border-border lg:hidden">
        {categories.map(([key, label]) => (
          <Link
            key={key}
            href={academicHref(base, { ...filters, category: key })}
            aria-current={key === activeCategory ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-t-md border-b-2 px-2 text-sm font-medium ${key === activeCategory ? "border-primary bg-primary-soft text-primary" : "border-transparent text-foreground hover:bg-neutral-soft"}`}
          >
            {label}
            {matches && <span className="rounded-full bg-surface px-1.5 text-xs tabular-nums">{matches.filter((row) => row.category === key).length}</span>}
          </Link>
        ))}
      </nav>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
        <Input
          ref={searchRef}
          type="search"
          aria-label={review ? "Search reviews" : "Search assignments"}
          placeholder={review ? "Search reviews…" : "Search assignments…"}
          icon={Search}
          value={query}
          onBlur={cancelRowRestoration}
          onKeyDown={cancelRowRestoration}
          onPointerDown={cancelRowRestoration}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select aria-label="Filter by project" value={activeProject} onChange={(event) => setProject(event.target.value)} className="h-10 min-w-0 rounded-md border border-border bg-surface px-3 text-sm">
          <option value="all">All projects</option>
          {projects.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      {unavailable ? (
        <Card role="alert" className="flex flex-wrap items-center justify-between gap-3 p-card text-sm">
          <p>Unable to load {review ? "reviews" : "assignments"}.</p>
          <Button variant="outline" size="sm" onClick={retry}>Try Again</Button>
        </Card>
      ) : !visible ? (
        <Card role="status" className="p-card text-sm text-muted">Loading {review ? "reviews" : "assignments"}…</Card>
      ) : !visible.length ? (
        <Card className="p-card text-sm text-muted">No {review ? "submissions" : "assignments"} in this view.</Card>
      ) : (
        <Card className="overflow-hidden">
          <ul ref={listRef} className="divide-y divide-border">
            {visible.map(({ id, task, submission, category: status }) => (
              <li key={id}>
                <Link
                  data-work-id={id}
                  onFocus={(event) => { focusedRowRef.current = event.currentTarget; }}
                  onBlur={(event) => {
                    if (event.relatedTarget) focusedRowRef.current = null;
                  }}
                  href={academicHref(`${base}/${encodeURIComponent(task.id)}${review ? `/${encodeURIComponent(submission.id)}` : ""}`, filters)}
                  className="flex min-w-0 flex-wrap items-center gap-3 px-4 py-3 hover:bg-primary-soft focus-visible:outline-offset-[-2px]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><ClipboardList size={16} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-[1_1_8rem]">
                    <span className="block wrap-break-word text-sm font-semibold">{task.title}</span>
                    <span className="block wrap-break-word text-xs text-muted">
                      {review ? `${submission.submitter.name} · ` : ""}{task.projectName}
                      {submission ? ` · Attempt #${submission.attempt}` : ""}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      <CalendarDays size={15} aria-hidden="true" />
                      {review ? new Date(submission.submittedAt).toLocaleDateString() : formatTaskDate(task.dueDate)}
                    </span>
                    <Badge variant={variants[status]}>
                      {review && status === "pending" && !submission.canReview
                        ? "Submitted"
                        : categories.find(([key]) => key === status)?.[1]}
                    </Badge>
                  </span>
                  <ArrowUpRight size={16} className="ml-auto shrink-0 text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
