import { CheckCircle2, MessageSquare } from "lucide-react";

import { TASK_REVIEW_DECISION } from "../constants/taskReviewConstants";

function formatReviewDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString();
}

export default function TaskReviewFeedback({ review }) {
  if (!review) return null;

  const isApproved = review.decision === TASK_REVIEW_DECISION.APPROVED;
  const ReviewIcon = isApproved ? CheckCircle2 : MessageSquare;

  return (
    <section
      aria-label="Submission review feedback"
      className={`min-w-0 space-y-3 rounded-lg border border-border p-4 ${isApproved ? "bg-success-soft" : "bg-warning-soft"}`}
    >
      <div className="flex items-center gap-2">
        <ReviewIcon
          size={18}
          aria-hidden="true"
          className={isApproved ? "shrink-0 text-success" : "shrink-0 text-warning"}
        />
        <h4 className="text-sm font-semibold">{review.decision}</h4>
      </div>
      <div className="space-y-1 wrap-break-word text-xs text-muted">
        <p>Reviewed by <span className="font-medium">{review.reviewer?.name || "Unknown user"}</span></p>
        <p>{formatReviewDate(review.reviewedAt)}</p>
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Teacher Feedback</p>
        {review.feedback ? (
          <p className="whitespace-pre-wrap wrap-break-word text-sm">{review.feedback}</p>
        ) : (
          <p className="text-sm italic text-muted">No additional feedback provided.</p>
        )}
      </div>
      {!isApproved && (
        <p className="text-xs text-muted">A revised submission can be provided as a new attempt.</p>
      )}
    </section>
  );
}
