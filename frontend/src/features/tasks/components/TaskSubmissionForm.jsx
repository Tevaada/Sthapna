"use client";

import { useId, useRef, useState } from "react";
import { Send, Paperclip, X } from "lucide-react";

import Button from "@/components/ui/Button";

import {
  TASK_SUBMISSION_LIMITS,
  TASK_SUBMISSION_FILE_TYPES,
} from "../constants/taskSubmissionConstants";

import {
  prepareTaskAttachments,
  formatAttachmentSize,
} from "../utils/taskAttachment";

import {
  validateTaskSubmissionInput,
} from "../utils/taskSubmissionValidation";

const fieldClassName =
  "w-full min-w-0 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

export default function TaskSubmissionForm({
  onSubmit,
  disabled = false,
}) {
  const id = useId();

  const [notes, setNotes] = useState("");
  const [links, setLinks] = useState("");
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(false);

  const submittingRef = useRef(false);
  const fileInputRef = useRef(null);

  const isBusy = disabled || isSubmitting;

  function handleFiles(event) {
    const selectedFiles = Array.from(
      event.target.files ?? []
    );

    event.target.value = "";

    if (isBusy) return;

    const nextFiles = [...files, ...selectedFiles];

    try {
      prepareTaskAttachments(nextFiles);

      setFiles(nextFiles);
      setError("");
      setSuccess("");
    } catch (error) {
      setError(error.message);
    }
  }

  function removeFile(index) {
    if (isBusy) return;

    setFiles((previous) =>
      previous.filter((_, i) => i !== index)
    );

    setError("");
  }

  function resetForm() {
    setNotes("");
    setLinks("");
    setFiles([]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      isBusy ||
      uncertain ||
      submittingRef.current
    ) return;

    setError("");
    setSuccess("");

    const parsedLinks = links
      .split(/\r?\n/)
      .map((link) => link.trim())
      .filter(Boolean);

    let prepared;

    try {
      prepared = prepareTaskAttachments(files);
    } catch (error) {
      setError(error.message);
      return;
    }

    const validation = validateTaskSubmissionInput({
      notes,
      links: parsedLinks,
      attachments: prepared.attachments,
    });

    if (!validation.isValid) {
      setError(
        Object.values(validation.errors)[0]
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit({
        notes: validation.values.notes,
        links: validation.values.links,
        files: [...files],
      });

      resetForm();
      setSuccess("Work submitted successfully.");
    } catch (error) {
      if (error?.code === "committed") {
        resetForm();
        setSuccess(error.message);
      } else {
        if (error?.code === "uncertain") {
          setUncertain(true);
        }

        setError(
          error?.message ??
          "Unable to submit your work."
        );
      }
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
        <h5 className="text-sm font-semibold text-foreground">
          Submit Work
        </h5>

        <p className="mt-1 text-xs text-muted">
          Provide notes, links or files as evidence of your work.
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor={`${id}-notes`}
          className="text-sm font-medium text-foreground"
        >
          Submission notes
        </label>

        <textarea
          id={`${id}-notes`}
          value={notes}
          rows={4}
          maxLength={
            TASK_SUBMISSION_LIMITS.NOTES_MAX_LENGTH
          }
          disabled={isBusy}
          placeholder="Describe what you completed..."
          className={`${fieldClassName} resize-y`}
          onChange={(event) => {
            setNotes(event.target.value);
            setSuccess("");
          }}
        />

        <p className="text-right text-xs text-muted">
          {notes.length} / 2000
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor={`${id}-links`}
          className="text-sm font-medium text-foreground"
        >
          External links
        </label>

        <textarea
          id={`${id}-links`}
          value={links}
          rows={3}
          disabled={isBusy}
          maxLength={10244}
          placeholder="https://github.com/..."
          className={`${fieldClassName} resize-y`}
          onChange={(event) => {
            setLinks(event.target.value);
            setSuccess("");
          }}
        />

        <p className="text-xs text-muted">
          One HTTP or HTTPS link per line. Maximum 5 links.
        </p>
      </div>

      <div className="min-w-0 space-y-3">
        <p className="text-sm font-medium">Attachments</p>
        <label className="relative flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-primary/35 bg-primary-soft/50 p-3 text-sm font-semibold text-primary focus-within:ring-2 focus-within:ring-primary has-disabled:opacity-60">
        <Paperclip size={19} aria-hidden="true" />
        Choose files
        <input aria-label="Choose files"
          id={`${id}-files`}
          ref={fileInputRef}
          type="file"
          multiple
          accept={TASK_SUBMISSION_FILE_TYPES
            .map((extension) => `.${extension}`)
            .join(",")}
          disabled={
            isBusy ||
            files.length >=
              TASK_SUBMISSION_LIMITS.MAX_ATTACHMENTS
          }
          onChange={handleFiles}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        </label>

        <p className="text-xs text-muted">
          Maximum 5 files, 10 MB each and 25 MB total.
        </p>

        {files.length > 0 && (
          <ul className="space-y-2">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-border p-3"
              >
                <Paperclip
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                  <p className="wrap-break-word text-sm text-foreground">
                    {file.name}
                  </p>

                  <p className="text-xs text-muted">
                    {formatAttachmentSize(file.size)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  aria-label={`Remove ${file.name}`}
                  onClick={() => removeFile(index)}
                  className="shrink-0 rounded-md p-2 text-muted hover:text-danger focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="wrap-break-word rounded-lg bg-danger-soft p-3 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {uncertain && (
        <p className="text-xs text-muted">
          Wait until submission history is available.
          Check whether your work was saved before submitting again.
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-lg border border-border p-3 text-sm text-success"
        >
          {success}
        </p>
      )}

      <div className="flex justify-end">
        <Button
          type="submit"
          icon={Send}
          loading={isSubmitting}
          loadingText="Submitting..."
          disabled={isBusy || uncertain}
        >
          Submit Work
        </Button>
      </div>
    </form>
  );
}
