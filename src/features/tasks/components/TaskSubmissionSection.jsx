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

import TaskSubmissionForm from "./TaskSubmissionForm";
import TaskSubmissionHistory from "./TaskSubmissionHistory";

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
  getTaskSubmissionAttachment,
}) {
  const [result, setResult] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);

  const activeRef = useRef(false);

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
    <section className="min-w-0 space-y-4 border-t border-border pt-6">
      <div className="space-y-1">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <FileCheck
            size={18}
            aria-hidden="true"
          />

          Task Submissions
        </h4>

        <p className="text-xs text-muted">
          Submit completed work and review
          previous submission attempts.
        </p>
      </div>

      {(canSubmit ||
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
      ) : (
        <TaskSubmissionHistory
          submissions={submissions}
          onDownload={handleDownload}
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
}) {
  const {
    scopeKey,
    tasks,
    isLoading,
    error,
    getTaskSubmissions,
    submitTask,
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
      ])}
      taskId={taskId}
      tasks={tasks}
      isLoading={isLoading}
      disabled={disabled}
      getTaskSubmissions={getTaskSubmissions}
      submitTask={submitTask}
      getTaskSubmissionAttachment={
        getTaskSubmissionAttachment
      }
    />
  );
}
