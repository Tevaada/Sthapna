"use client";

import { useEffect, useRef, useState } from "react";

import {
  Download,
  FileText,
  ExternalLink,
  Paperclip,
  ClipboardCheck,
} from "lucide-react";

import TaskReviewFeedback from "./TaskReviewFeedback";

import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

import {
  TASK_SUBMISSION_STATUS_CONFIG,
  TASK_SUBMISSION_DEFAULTS,
} from "../constants/taskSubmissionConstants";

import {
  formatAttachmentSize,
} from "../utils/taskAttachment";

import {
  isValidSubmissionLink,
} from "../utils/taskSubmissionValidation";

function formatTimestamp(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function SubmissionItem({
  submission,
  onDownload,
  onStartReview,
  activeReviewId,
  disabled,
}) {
  const [downloadingId, setDownloadingId] =
    useState(null);

  const [error, setError] = useState("");

  const activeRef = useRef(false);
  const downloadingRef = useRef(false);

  useEffect(() => {
    activeRef.current = true;

    return () => {
      activeRef.current = false;
    };
  }, []);

  async function handleDownload(attachmentId) {
    if (disabled || downloadingRef.current) return;

    downloadingRef.current = true;
    setDownloadingId(attachmentId);
    setError("");

    try {
      const attachment = await onDownload(
        submission.id,
        attachmentId,
        {
          assertActive: () => {
            if (!activeRef.current) {
              throw new Error("Download cancelled.");
            }
          },
        }
      );

      if (!activeRef.current) return;

      const url = URL.createObjectURL(
        attachment.blob
      );

      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = attachment.name;

      try {
        document.body.appendChild(anchor);
        anchor.click();
      } finally {
        anchor.remove();

        setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1000);
      }
    } catch (error) {
      if (activeRef.current) {
        setError(
          error?.message ??
          "Unable to download attachment."
        );
      }
    } finally {
      downloadingRef.current = false;

      if (activeRef.current) {
        setDownloadingId(null);
      }
    }
  }

  return (
    <li className="min-w-0 space-y-4 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h5 className="text-sm font-semibold text-foreground">
            Attempt #{submission.attempt}
          </h5>

          <p className="wrap-break-word text-sm text-muted">
            {submission.submitter?.name ??
              "Unknown user"}
          </p>

          <time
            dateTime={submission.submittedAt}
            className="text-xs text-muted"
          >
            {formatTimestamp(
              submission.submittedAt
            )}
          </time>
        </div>

        <Badge
          variant={
            TASK_SUBMISSION_STATUS_CONFIG[
              submission.status
            ]?.variant ?? "default"
          }
        >
          {submission.status}
        </Badge>
      </div>

      {submission.notes && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted">
            Submission notes
          </p>

          <p className="whitespace-pre-wrap wrap-break-word rounded-lg bg-neutral-soft p-3 text-sm text-foreground">
            {submission.notes}
          </p>
        </div>
      )}

      {submission.links.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted">
            External links
          </p>

          {submission.links
            .filter(isValidSubmissionLink)
            .map((link) => (
              <a
                key={link}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-start gap-2 rounded-lg border border-border p-3 text-sm text-primary hover:underline"
              >
                <ExternalLink
                  size={16}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />

                <span className="min-w-0 wrap-break-word">
                  {link}
                </span>
              </a>
            ))}
        </div>
      )}

      {submission.attachments.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted">
            Attachments
          </p>

          {submission.attachments.map(
            (attachment) => (
              <div
                key={attachment.id}
                className="flex min-w-0 flex-wrap items-center gap-3 rounded-lg border border-border p-3"
              >
                <Paperclip
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                  <p className="wrap-break-word text-sm text-foreground">
                    {attachment.name}
                  </p>

                  <p className="text-xs text-muted">
                    {formatAttachmentSize(
                      attachment.size
                    )}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Download}
                  loading={
                    downloadingId === attachment.id
                  }
                  disabled={
                    disabled ||
                    downloadingId !== null
                  }
                  onClick={() =>
                    handleDownload(attachment.id)
                  }
                  aria-label={`Download ${attachment.name}`}
                >
                  Download
                </Button>
              </div>
            )
          )}
        </div>
      )}

      {submission.review && <TaskReviewFeedback review={submission.review} />}

      {onStartReview && submission.canReview && !submission.review && (
        <div className="flex justify-end border-t border-border pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={ClipboardCheck}
            disabled={disabled || Boolean(activeReviewId)}
            onClick={() => onStartReview(submission.id)}
          >
            {activeReviewId === submission.id ? "Review in Progress" : "Review Submission"}
          </Button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="wrap-break-word text-sm text-danger"
        >
          {error}
        </p>
      )}
    </li>
  );
}

export default function TaskSubmissionHistory({
  submissions = [],
  heading,
  onDownload,
  onStartReview,
  activeReviewId = null,
  disabled = false,
}) {
  const [visibleCount, setVisibleCount] =
    useState(TASK_SUBMISSION_DEFAULTS.PAGE_SIZE);

  return (
    <div className="min-w-0 space-y-3">
      <h5 className="text-sm font-semibold text-foreground">
        {heading ?? `Submission History (${submissions.length})`}
      </h5>

      {submissions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <FileText
            size={26}
            className="mx-auto mb-2 text-muted"
            aria-hidden="true"
          />

          <p className="text-sm text-muted">
            No submissions yet.
          </p>
        </div>
      ) : (
        <ul className="min-w-0 space-y-3">
          {submissions
            .slice(0, visibleCount)
            .map((submission) => (
              <SubmissionItem
                key={submission.id}
                submission={submission}
                onDownload={onDownload}
                onStartReview={onStartReview}
                activeReviewId={activeReviewId}
                disabled={disabled}
              />
            ))}
        </ul>
      )}

      {visibleCount < submissions.length && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setVisibleCount(
                (count) =>
                  count +
                  TASK_SUBMISSION_DEFAULTS.PAGE_SIZE
              )
            }
          >
            Load More Submissions
          </Button>
        </div>
      )}
    </div>
  );
}
