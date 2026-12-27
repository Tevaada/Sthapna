"use client";

import { useId, useRef, useState } from "react";

import Button from "@/components/ui/Button";

import {
  TASK_REVIEW_DECISION,
  TASK_REVIEW_DECISION_OPTIONS,
  TASK_REVIEW_LIMITS,
  TASK_REVIEW_DEFAULTS,
} from "../constants/taskReviewConstants";
import { validateTaskReviewInput } from "../utils/taskReviewValidation";

export default function TaskReviewForm({
  submission,
  onReview,
  onCancel,
  onRefresh,
  disabled = false,
  refreshDisabled = disabled,
}) {
  const id = useId();
  const [decision, setDecision] = useState(TASK_REVIEW_DEFAULTS.decision);
  const [feedback, setFeedback] = useState(TASK_REVIEW_DEFAULTS.feedback);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requiresRefresh, setRequiresRefresh] = useState(false);
  const submittingRef = useRef(false);

  const isDisabled = disabled || isSubmitting || requiresRefresh;
  const requiresFeedback = decision === TASK_REVIEW_DECISION.REVISION_REQUIRED;

  async function handleSubmit(event) {
    event.preventDefault();
    if (isDisabled || submittingRef.current || !submission?.canReview) return;

    setError("");
    const validation = validateTaskReviewInput({ decision, feedback });
    setFieldErrors(validation.errors);
    if (!validation.isValid) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      await onReview(submission.id, validation.values);
    } catch (requestError) {
      const code = requestError?.code;
      if (["uncertain", "committed", "conflict", "permission", "missing", "scope"].includes(code)) {
        setRequiresRefresh(true);
      }
      if (requestError?.fieldErrors) setFieldErrors(requestError.fieldErrors);

      setError(
        code === "uncertain" || code === "committed"
          ? "The review outcome could not be confirmed here. Refresh submission history and check whether the review was saved before trying again."
          : requestError?.message || "Unable to save the review."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="min-w-0 space-y-4 rounded-lg border border-border p-4"
    >
      <div>
        <h4 className="font-semibold">Review Submission</h4>
        <p className="mt-1 wrap-break-word text-sm text-muted">
          Review attempt {submission.attempt} by {submission.submitter?.name || "Unknown user"}.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <fieldset
        disabled={isDisabled}
        aria-describedby={fieldErrors.decision ? `${id}-decision-error` : undefined}
        className="space-y-2"
      >
        <legend className="mb-2 text-sm font-medium">Review decision</legend>
        {TASK_REVIEW_DECISION_OPTIONS.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-3 text-sm"
          >
            <input
              type="radio"
              name={`${id}-decision`}
              value={option.value}
              checked={decision === option.value}
              onChange={(event) => {
                setDecision(event.target.value);
                setFieldErrors((previous) => ({ ...previous, decision: "", feedback: "" }));
                setError("");
              }}
            />
            {option.label}
          </label>
        ))}
        {fieldErrors.decision && (
          <p id={`${id}-decision-error`} role="alert" className="text-sm text-danger">
            {fieldErrors.decision}
          </p>
        )}
      </fieldset>

      <div className="space-y-2">
        <label htmlFor={`${id}-feedback`} className="text-sm font-medium">
          Feedback <span className="font-normal text-muted">({requiresFeedback ? "Required" : "Optional"})</span>
        </label>
        <textarea
          id={`${id}-feedback`}
          value={feedback}
          onChange={(event) => {
            setFeedback(event.target.value);
            setFieldErrors((previous) => ({ ...previous, feedback: "" }));
            setError("");
          }}
          disabled={isDisabled}
          required={requiresFeedback}
          maxLength={TASK_REVIEW_LIMITS.FEEDBACK_MAX_LENGTH}
          rows={4}
          placeholder="Provide feedback on the submitted work..."
          aria-invalid={Boolean(fieldErrors.feedback)}
          aria-describedby={fieldErrors.feedback ? `${id}-feedback-error` : undefined}
          className="w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        />
        <div className="flex flex-wrap justify-between gap-2">
          {fieldErrors.feedback && (
            <p id={`${id}-feedback-error`} role="alert" className="text-sm text-danger">
              {fieldErrors.feedback}
            </p>
          )}
          <span className="ml-auto text-xs text-muted">
            {feedback.length}/{TASK_REVIEW_LIMITS.FEEDBACK_MAX_LENGTH}
          </span>
        </div>
      </div>

      {decision && (
        <p className="rounded-md bg-neutral-soft p-3 text-sm">
          {requiresFeedback
            ? "The member can read your feedback and submit another attempt."
            : "Approving the submission leaves the task status unchanged."}
        </p>
      )}

      <p className="text-xs text-muted">A saved review is final for this submission attempt.</p>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        {requiresRefresh && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onRefresh();
              setRequiresRefresh(false);
              setError("");
            }}
            disabled={refreshDisabled || isSubmitting}
          >
            Refresh History
          </Button>
        )}
        <Button type="submit" disabled={isDisabled || !submission.canReview} loading={isSubmitting} loadingText="Saving Review...">
          {requiresFeedback ? "Request Revision" : decision === TASK_REVIEW_DECISION.APPROVED ? "Approve Submission" : "Save Review"}
        </Button>
      </div>
    </form>
  );
}
