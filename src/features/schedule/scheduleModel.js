import { getAssignmentCategory } from "@/features/tasks/utils/academicWorkflow";
import { getTaskDeadlineInfo, TASK_DEADLINE } from "@/features/tasks/utils/taskDeadline";
import { TASK_SUBMISSION_STATUS } from "@/features/tasks/constants/taskSubmissionConstants";

export function taskDestination({ workspace, task, assignment }) {
  const base = `/workspaces/${encodeURIComponent(workspace.id)}`;
  const id = encodeURIComponent(task.id);
  return assignment ? `${base}/assignments/${id}` : `${base}/tasks?task=${id}`;
}

export function calendarCategory(entry, today) {
  if (entry.assignment) return getAssignmentCategory(entry.task, entry.submissions[0], today);
  if (entry.canReview) {
    if (entry.submissions.some(({ status }) => status === TASK_SUBMISSION_STATUS.SUBMITTED)) return "pending";
    const authors = new Set();
    for (const submission of entry.submissions) {
      if (authors.has(submission.submittedBy)) continue;
      authors.add(submission.submittedBy);
      if (submission.status === TASK_SUBMISSION_STATUS.REVISION_REQUIRED) return "revision";
    }
  }
  return getAssignmentCategory(entry.task, null, today);
}

export function buildNotifications(entries, user, today) {
  if (!user) return [];
  return entries.flatMap((entry) => {
    const { workspace, task, assignment, deadlineChanges, canReview, submissions } = entry;
    const href = taskDestination(entry);
    const result = [];
    function add(kind, source, title, at, destination = href, dateOnly = false) {
      result.push({
        id: JSON.stringify([workspace.id, kind, task.id, source]),
        workspace, taskTitle: task.title, projectName: task.projectName,
        title, at, href: destination, dateOnly,
      });
    }
    if (user.role === "student" && assignment) {
      if (assignment.assignedBy !== user.id) {
        add("assignment", assignment.id, "Task assigned", assignment.assignedAt);
      }
      for (const event of deadlineChanges) {
        if (event.actorId !== user.id) add("deadline", event.id, "Task deadline changed", event.createdAt);
      }
      const { state } = getTaskDeadlineInfo(task, today);
      if ([TASK_DEADLINE.DUE_TODAY, TASK_DEADLINE.DUE_SOON].includes(state)) {
        add("reminder", task.dueDate, "Upcoming deadline", task.dueDate, href, true);
      }
    }
    for (const submission of submissions) {
      if (canReview && submission.submittedBy !== user.id) {
        const reviewHref = `/workspaces/${encodeURIComponent(workspace.id)}/review/${encodeURIComponent(task.id)}/${encodeURIComponent(submission.id)}`;
        add("submitted", submission.id, "Work submitted", submission.submittedAt, reviewHref);
      }
      if (assignment && submission.submittedBy === user.id && submission.review && submission.review.reviewedBy !== user.id) {
        add("reviewed", submission.review.id,
          submission.status === TASK_SUBMISSION_STATUS.APPROVED ? "Submission approved" : "Revision requested",
          submission.review.reviewedAt);
      }
    }
    return result;
  }).sort((a, b) => b.at.slice(0, 10).localeCompare(a.at.slice(0, 10)) ||
    Number(a.dateOnly) - Number(b.dateOnly) || (Date.parse(b.at) - Date.parse(a.at)) ||
    a.id.localeCompare(b.id));
}
