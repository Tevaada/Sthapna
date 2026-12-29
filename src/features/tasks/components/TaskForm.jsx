
"use client";

import DatePicker from "@/components/ui/form/DatePicker";

import { useState, useRef } from "react";
import { Plus, Save, CircleAlert } from "lucide-react";

import Button from "@/components/ui/Button";
import TaskAssigneePicker from "./TaskAssigneePicker";

import {
  TASK_DEFAULTS,
  TASK_LIMITS,
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
} from "../constants/taskConstants";

import {
  validateTaskData,
} from "../utils/taskValidation";
import { getTaskEditVersion } from "../utils/taskMutationError";

// ==========================================
// FORM STYLES
// ==========================================

const fieldClassName =
  "w-full min-w-0 rounded-lg border bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:opacity-70";

function getFieldClassName(error) {
  return `${fieldClassName} ${
    error ? "border-danger" : "border-border"
  }`;
}

// ==========================================
// INITIAL FORM VALUES
// ==========================================

function getInitialValues(initialValues) {
  return {
    projectId: initialValues?.projectId ?? "",
    title: initialValues?.title ?? "",
    description: initialValues?.description ?? "",
    priority:
      initialValues?.priority ??
      TASK_DEFAULTS.priority,
    status:
      initialValues?.status ??
      TASK_DEFAULTS.status,
    startDate: initialValues?.startDate ?? "",
    dueDate: initialValues?.dueDate ?? "",
  };
}

// ==========================================
// REUSABLE FORM FIELD
// ==========================================

function TaskFormField({
  name,
  label,
  required = false,
  error,
  hint,
  children,
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label
        htmlFor={`task-${name}`}
        className="block text-sm font-medium text-foreground"
      >
        {label}

        {required && (
          <span className="ml-1 text-danger">
            *
          </span>
        )}
      </label>

      {children}

      {hint && (
        <p
          id={`task-${name}-hint`}
          className="text-xs text-muted"
        >
          {hint}
        </p>
      )}

      {error && (
        <p
          id={`task-${name}-error`}
          role="alert"
          className="text-xs text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}

// ==========================================
// TASK FORM
// ==========================================

export default function TaskForm({
  mode = "create",
  projects = [],
  loadAssignees,
  initialValues = null,
  onSubmit,
  onCancel,
  isProcessing = false,
  isSuspended = false,
}) {
  const isEdit = mode === "edit";

  const [values, setValues] = useState(() =>
    getInitialValues(initialValues)
  );
  const [editVersion, setEditVersion] = useState(() => getTaskEditVersion(initialValues));
  const [initialAssignees, setInitialAssignees] = useState(() => initialValues?.assigneeIds ?? []);
  const [assigneeIds, setAssigneeIds] = useState(() => initialValues?.assigneeIds ?? []);
  const [hasConflict, setHasConflict] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] =
    useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const submittingRef = useRef(false);

  const isBusy =
    isSubmitting || isProcessing;
  const conflict = isEdit && (hasConflict ||
    (!isSuspended && getTaskEditVersion(initialValues) !== editVersion));

  const hasProjects = projects.length > 0;

  const selectedProject = projects.find(
    (project) => project.id === values.projectId
  );

  const canSubmit =
    !isBusy &&
    !isSuspended &&
    !conflict &&
    hasProjects &&
    (!isEdit || Boolean(selectedProject));

  // ========================================
  // FIELD CHANGE HANDLER
  // ========================================

  function handleChange(event) {
    const { name, value } = event.target;

    if (isBusy || isSuspended) {
      return;
    }

    if (isEdit && name === "projectId") {
      return;
    }

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));
    if (name === "projectId" && value !== values.projectId) setAssigneeIds([]);

    setErrors((previous) => {
      const nextErrors = { ...previous };

      delete nextErrors[name];

      if (name === "startDate") {
        delete nextErrors.dueDate;
      }

      return nextErrors;
    });

    setSubmitError("");
  }

  function loadLatestVersion() {
    if (isBusy || isSuspended || !initialValues) return;
    setValues(getInitialValues(initialValues));
    setEditVersion(getTaskEditVersion(initialValues));
    setInitialAssignees(initialValues.assigneeIds ?? []);
    setAssigneeIds(initialValues.assigneeIds ?? []);
    setHasConflict(false);
    setErrors({});
    setSubmitError("");
  }

  // ========================================
  // ACCESSIBILITY ATTRIBUTES
  // ========================================

  function getFieldProps(name, hasHint = false) {
    const descriptions = [];

    if (hasHint) {
      descriptions.push(`task-${name}-hint`);
    }

    if (errors[name]) {
      descriptions.push(`task-${name}-error`);
    }

    return {
      id: `task-${name}`,
      name,
      value: values[name],
      onChange: handleChange,
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby":
        descriptions.join(" ") || undefined,
      className: getFieldClassName(errors[name]),
    };
  }

  // ========================================
  // FORM SUBMISSION
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    setSubmitError("");

    const validation = validateTaskData({
      ...values,
      projectId: isEdit
        ? initialValues?.projectId
        : values.projectId,
    });

    const validationErrors = {
      ...validation.errors,
    };

    const projectExists = projects.some(
      (project) =>
        project.id === validation.values.projectId
    );

    if (!projectExists) {
      validationErrors.projectId =
        "Please select an available project.";
    }

    setErrors(validationErrors);

    if (
      !validation.isValid ||
      Object.keys(validationErrors).length > 0
    ) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const assigneesChanged = assigneeIds.length !== initialAssignees.length ||
        assigneeIds.some((id) => !initialAssignees.includes(id));
      await onSubmit(
        validation.values,
        {
          expectedVersion: editVersion,
          assigneeIds: assigneesChanged ? assigneeIds : undefined,
          expectedAssigneeIds: isEdit && assigneesChanged ? initialAssignees : undefined,
        }
      );
    } catch (error) {
      if (error?.code === "conflict") setHasConflict(true);
      if (
        error?.fieldErrors &&
        typeof error.fieldErrors === "object"
      ) {
        setErrors(error.fieldErrors);
      }

      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to save the task. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  // ========================================
  // FORM INTERFACE
  // ========================================

  if (isSuspended) return null;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isBusy}
      className="min-w-0 space-y-5"
    >
      {conflict && (
        <div role="alert" className="space-y-3 rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm text-foreground">
          <p>This task changed while you were editing. Your draft is preserved. Load the latest version to discard the draft and review the current task before saving.</p>
          <Button type="button" variant="outline" onClick={loadLatestVersion} disabled={isBusy}>
            Load Latest Version
          </Button>
        </div>
      )}

      {/* Project availability */}

      {!hasProjects && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft p-3"
        >
          <CircleAlert
            size={18}
            className="mt-0.5 shrink-0 text-warning"
            aria-hidden="true"
          />

          <div className="min-w-0">
            <p className="text-sm font-medium text-warning">
              No available projects
            </p>

            <p className="mt-1 text-xs text-muted">
              {isEdit
                ? "The task project is currently unavailable."
                : "Create a project before creating a task."}
            </p>
          </div>
        </div>
      )}

      {/* Project selection */}

      <TaskFormField
        name="projectId"
        label="Project"
        required
        error={errors.projectId}
        hint={
          isEdit
            ? "The project cannot be changed after task creation."
            : undefined
        }
      >
        <select
          {...getFieldProps("projectId", isEdit)}
          disabled={
            isBusy || isEdit || !hasProjects
          }
          required
        >
          <option value="">
            Select a project
          </option>

          {isEdit &&
            values.projectId &&
            !selectedProject && (
              <option value={values.projectId}>
                Project unavailable
              </option>
            )}

          {projects.map((project) => (
            <option
              key={project.id}
              value={project.id}
            >
              {project.name}
            </option>
          ))}
        </select>
      </TaskFormField>

      <TaskAssigneePicker key={values.projectId} projectId={selectedProject?.id}
        selected={assigneeIds} loadAssignees={loadAssignees} disabled={isBusy || conflict}
        onChange={(ids) => { setAssigneeIds(ids); setSubmitError(""); }} />

      {/* Task title */}

      <TaskFormField
        name="title"
        label="Task title"
        required
        error={errors.title}
        hint={`${TASK_LIMITS.TITLE_MIN_LENGTH}–${TASK_LIMITS.TITLE_MAX_LENGTH} characters`}
      >
        <input
          {...getFieldProps("title", true)}
          type="text"
          placeholder="Enter task title"
          maxLength={TASK_LIMITS.TITLE_MAX_LENGTH}
          disabled={isBusy}
          required
        />
      </TaskFormField>

      {/* Description */}

      <TaskFormField
        name="description"
        label="Description"
        error={errors.description}
        hint={`${values.description.length} / ${TASK_LIMITS.DESCRIPTION_MAX_LENGTH} characters`}
      >
        <textarea
          {...getFieldProps("description", true)}
          rows={4}
          placeholder="Describe the task requirements..."
          maxLength={
            TASK_LIMITS.DESCRIPTION_MAX_LENGTH
          }
          disabled={isBusy}
          className={`${getFieldClassName(
            errors.description
          )} resize-y`}
        />
      </TaskFormField>

      {/* Priority and status */}

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">

        <TaskFormField
          name="priority"
          label="Priority"
          required
          error={errors.priority}
        >
          <select
            {...getFieldProps("priority")}
            disabled={isBusy}
            required
          >
            {TASK_PRIORITY_OPTIONS.map(
              (option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              )
            )}
          </select>
        </TaskFormField>

        <TaskFormField
          name="status"
          label="Status"
          required
          error={errors.status}
        >
          <select
            {...getFieldProps("status")}
            disabled={isBusy}
            required
          >
            {TASK_STATUS_OPTIONS.map(
              (option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              )
            )}
          </select>
        </TaskFormField>
      </div>

      {/* Start date and due date */}

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">

        <TaskFormField
          name="startDate"
          label="Start date"
          error={errors.startDate}
        >
          <DatePicker
            {...getFieldProps("startDate")}
            label="Start date"
            disabled={isBusy}
          />
        </TaskFormField>

        <TaskFormField
          name="dueDate"
          label="Due date"
          error={errors.dueDate}
        >
          <DatePicker
            {...getFieldProps("dueDate")}
            label="Due date"
            min={values.startDate || undefined}
            disabled={isBusy}
          />
        </TaskFormField>
      </div>

      {/* Submission error */}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger-soft p-3"
        >
          <CircleAlert
            size={18}
            className="mt-0.5 shrink-0 text-danger"
            aria-hidden="true"
          />

          <p className="min-w-0 wrap-break-word text-sm text-danger">
            {submitError}
          </p>
        </div>
      )}

      {/* Form actions */}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">

        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isBusy}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          variant="primary"
          icon={isEdit ? Save : Plus}
          loading={isBusy}
          loadingText={
            isEdit ? "Saving..." : "Creating..."
          }
          disabled={!canSubmit}
        >
          {isEdit
            ? "Save Changes"
            : "Create Task"}
        </Button>
      </div>
    </form>
  );
}
