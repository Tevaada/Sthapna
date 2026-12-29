"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  FileCheck,
  LoaderCircle,
  CircleAlert,
} from "lucide-react";

import Button from "@/components/ui/Button";

import { useTasks } from "../context/TaskProvider";
import { TASK_SUBMISSION_STATUS } from "../constants/taskSubmissionConstants";

import TaskSubmissionForm from "./TaskSubmissionForm";
import TaskSubmissionHistory from "./TaskSubmissionHistory";
import TaskReviewForm from "./TaskReviewForm";
import { taskMutationError } from "../utils/taskMutationError";

// ==========================================
// SUBMISSION SECTION CONTENT
// ==========================================

function SubmissionSectionContent({
  taskId,
  tasks,
  isLoading,
  disabled,
  getTaskSubmissions,
  submitTask,
  reviewTaskSubmission,
  getTaskSubmissionAttachment,
  mode,
  submissionId,
}) {
  const [result, setResult] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [activeReviewId, setActiveReviewId] = useState(null);
  const [showSubmissionForm, setShowSubmissionForm] = useState(false);

  const activeRef = useRef(false);
  const reviewingRef = useRef(false);

  useLayoutEffect(() => {
    activeRef.current = true;

    return () => {
      activeRef.current = false;
    };
  }, []);

  function assertActive() {
    if (!activeRef.current) {
      throw new Error(
        "Submission access is unavailable."
      );
    }
  }

  // ========================================
  // LOAD SUBMISSIONS
  // ========================================

  useEffect(() => {
    if (isLoading) return;

    let active = true;

    const timeoutId = setTimeout(async () => {
      try {
        const data = await getTaskSubmissions(
          taskId,
          {
            assertActive() {
              if (!active) {
                throw new Error(
                  "Submission request cancelled."
                );
              }
            },
          }
        );

        if (!active) return;

        setResult({
          tasks,
          refreshCount,
          data,
          error: "",
        });
      } catch {
        if (!active) return;

        setResult((previous) => ({
          tasks,
          refreshCount,
          data: previous?.data ?? null,
          error: "Unable to load task submissions.",
        }));
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [
    taskId,
    tasks,
    isLoading,
    refreshCount,
    getTaskSubmissions,
  ]);

  // ========================================
  // DERIVED STATE
  // ========================================

  const isCurrent =
    !isLoading &&
    result?.tasks === tasks &&
    result?.refreshCount === refreshCount;

  const loading = !isCurrent;

  const error = isCurrent
    ? result.error
    : "";

  const submissions =
    isCurrent && !error
      ? result.data?.submissions ?? []
      : [];

  const canSubmit =
    isCurrent &&
    !error &&
    Boolean(result.data?.canSubmit);

  const previouslyAllowed =
    Boolean(result?.data?.canSubmit);
  const latest = submissions[0];
  const selectedReviewSubmission = submissions.find((submission) => submission.id === submissionId);
  const reviewHistory = selectedReviewSubmission
    ? submissions.filter((submission) =>
        submission.id !== submissionId &&
        submission.submittedBy === selectedReviewSubmission.submittedBy
      )
    : [];

  const selectedSubmission = result?.data?.submissions.find(
    (submission) => submission.id === activeReviewId
  );
  const canReview = isCurrent && !error && Boolean(result.data?.canReview);
  const canReviewSelected = canReview && Boolean(selectedSubmission?.canReview) &&
    !selectedSubmission.review;
  const showReviewForm = Boolean(activeReviewId && selectedSubmission?.canReview) &&
    (canReviewSelected || loading || Boolean(error));

  useEffect(() => {
    if (!activeReviewId || !isCurrent || error || canReviewSelected) return;

    const timeoutId = setTimeout(() => setActiveReviewId(null), 0);
    return () => clearTimeout(timeoutId);
  }, [activeReviewId, isCurrent, error, canReviewSelected]);

  // ========================================
  // SUBMIT WORK
  // ========================================

  async function handleSubmit(input) {
    assertActive();

    if (!canSubmit || disabled) {
      throw new Error(
        "You cannot submit work at this time."
      );
    }

    try {
      return await submitTask(
        taskId,
        input,
        { assertActive }
      );
    } finally {
      if (activeRef.current) {
        setRefreshCount(
          (count) => count + 1
        );
      }
    }
  }

  function handleStartReview(submissionId) {
    if (disabled || loading || error || !canReview || activeReviewId || reviewingRef.current) return;
    const submission = submissions.find((item) => item.id === submissionId);
    if (submission?.canReview && !submission.review) setActiveReviewId(submissionId);
  }

  function handleCancelReview() {
    if (!reviewingRef.current) setActiveReviewId(null);
  }

  function handleRefreshReviews() {
    setRefreshCount((count) => count + 1);
  }

  async function handleReview(submissionId, input) {
    assertActive();
    if (
      disabled || loading || error || !canReviewSelected ||
      submissionId !== activeReviewId || reviewingRef.current
    ) {
      throw taskMutationError("permission", "Submission review is unavailable.");
    }

    reviewingRef.current = true;
    try {
      const reviewed = await reviewTaskSubmission(taskId, submissionId, input, { assertActive });
      if (activeRef.current) setActiveReviewId(null);
      return reviewed;
    } finally {
      reviewingRef.current = false;
      if (activeRef.current) handleRefreshReviews();
    }
  }

  // ========================================
  // DOWNLOAD ATTACHMENT
  // ========================================

  async function handleDownload(
    submissionId,
    attachmentId,
    options = {}
  ) {
    assertActive();

    if (loading || error || disabled) {
      throw new Error(
        "Attachment access is unavailable."
      );
    }

    const attachment =
      await getTaskSubmissionAttachment(
        taskId,
        submissionId,
        attachmentId,
        {
          ...options,

          assertActive() {
            assertActive();
            options.assertActive?.();
          },
        }
      );

    assertActive();
    options.assertActive?.();

    return attachment;
  }

  // ========================================
  // SUBMISSION INTERFACE
  // ========================================

  return (
    <section className="min-w-0 space-y-4 rounded-[14px] border border-border border-t-2 border-t-primary bg-surface p-4">
      {mode !== "review" && (
        <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <FileCheck
            size={18}
            aria-hidden="true"
          />

          {mode === "assignment" ? "Your submission" : "Task Submissions"}
        </h3>
      )}

      {mode === "assignment" && canSubmit && !showSubmissionForm && (
        <Button type="button" disabled={disabled} onClick={() => setShowSubmissionForm(true)}>
          {latest?.status === TASK_SUBMISSION_STATUS.REVISION_REQUIRED
            ? "Submit revised work"
            : latest ? "Submit another attempt" : "Submit work"}
        </Button>
      )}

      {mode !== "review" && (mode !== "assignment" || showSubmissionForm) && (canSubmit ||
        ((loading || error) && previouslyAllowed)) && (
        <TaskSubmissionForm
          onSubmit={handleSubmit}
          disabled={
            disabled ||
            loading ||
            !canSubmit
          }
        />
      )}

      {showReviewForm && (
        <TaskReviewForm
          key={activeReviewId}
          submission={selectedSubmission}
          onReview={handleReview}
          onCancel={handleCancelReview}
          onRefresh={handleRefreshReviews}
          disabled={disabled || loading || Boolean(error) || !canReviewSelected}
          refreshDisabled={disabled || loading}
        />
      )}

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 py-6 text-sm text-muted"
        >
          <LoaderCircle
            size={18}
            className="animate-spin text-primary"
            aria-hidden="true"
          />

          Loading submissions...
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
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setRefreshCount(
                (count) => count + 1
              )
            }
          >
            Try Again
          </Button>
        </div>
      ) : mode === "review" ? (
        canReview && selectedReviewSubmission ? (
          <>
            <TaskSubmissionHistory
              submissions={[selectedReviewSubmission]}
              heading="Selected submission"
              onDownload={handleDownload}
              onStartReview={handleStartReview}
              activeReviewId={activeReviewId}
              disabled={disabled}
            />
            {reviewHistory.length > 0 && (
              <details className="rounded-lg border border-border bg-surface p-4">
                <summary className="cursor-pointer text-sm font-semibold">Other attempts ({reviewHistory.length})</summary>
                <div className="mt-4">
                  <TaskSubmissionHistory
                    submissions={reviewHistory}
                    onDownload={handleDownload}
                    disabled={disabled}
                  />
                </div>
              </details>
            )}
          </>
        ) : (
          <p role="status" className="rounded-lg border border-border bg-surface p-4 text-sm">
            This submission is unavailable.
          </p>
        )
      ) : mode === "assignment" ? (
        <>
          {latest ? (
            <TaskSubmissionHistory
              submissions={[latest]}
              heading="Latest attempt"
              onDownload={handleDownload}
              disabled={disabled}
            />
          ) : (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted">No work submitted yet.</p>
          )}
          {submissions.length > 1 && (
            <details className="rounded-lg border border-border bg-surface p-4">
              <summary className="cursor-pointer text-sm font-semibold">Earlier attempts ({submissions.length - 1})</summary>
              <div className="mt-4">
                <TaskSubmissionHistory
                  submissions={submissions.slice(1)}
                  onDownload={handleDownload}
                  disabled={disabled}
                />
              </div>
            </details>
          )}
        </>
      ) : (
        <TaskSubmissionHistory
          submissions={submissions}
          onDownload={handleDownload}
          onStartReview={handleStartReview}
          activeReviewId={activeReviewId}
          disabled={disabled}
        />
      )}
    </section>
  );
}

// ==========================================
// SCOPE PROTECTION
// ==========================================

export default function TaskSubmissionSection({
  taskId,
  disabled = false,
  mode = "task",
  submissionId = null,
}) {
  const {
    scopeKey,
    tasks,
    isLoading,
    error,
    getTaskSubmissions,
    submitTask,
    reviewTaskSubmission,
    getTaskSubmissionAttachment,
  } = useTasks();

  if (
    !scopeKey ||
    error ||
    (
      !isLoading &&
      !tasks.some(
        (task) => task.id === taskId
      )
    )
  ) {
    return null;
  }

  return (
    <SubmissionSectionContent
      key={JSON.stringify([
        scopeKey,
        taskId,
        mode,
        submissionId,
      ])}
      taskId={taskId}
      tasks={tasks}
      isLoading={isLoading}
      disabled={disabled}
      mode={mode}
      submissionId={submissionId}
      getTaskSubmissions={getTaskSubmissions}
      submitTask={submitTask}
      reviewTaskSubmission={reviewTaskSubmission}
      getTaskSubmissionAttachment={
        getTaskSubmissionAttachment
      }
    />
  );
}
