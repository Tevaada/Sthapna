"use client";

import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Plus,
  LoaderCircle,
  CircleAlert,
  RefreshCw,
  ListTodo,
  SearchX,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

import {
  Modal,
  ConfirmDialog,
} from "@/components/ui/overlay";

import {
  useToast,
} from "@/components/ui/feedback/ToastProvider";

import {
  useProjects,
} from "@/features/projects/context/ProjectProvider";

import { useTasks } from "../context/TaskProvider";
import { TASK_SORT } from "../constants/taskConstants";
import { sortTasks } from "../utils/taskSorting";

import {
  getTaskEditVersion,
  taskMutationError,
} from "../utils/taskMutationError";
import { getTaskDeadlineInfo, TASK_DEADLINE } from "../utils/taskDeadline";

import TaskStatistics from "./TaskStatistics";
import TaskToolbar from "./TaskToolbar";
import TaskBoard from "./TaskBoard";
import TaskList from "./TaskList";
import TaskDetailsModal from "./TaskDetailsModal";
import TaskForm from "./TaskForm";
import TaskMembersModal from "./TaskMembersModal";
import useTaskDeadlineDate from "../hooks/useTaskDeadlineDate";

// ==========================================
// TASK DATA NOTICE
// ==========================================

function TaskDataNotice({
  error,
  onRetry,
  onClose,
  isProcessing,
}) {
  return (
    <div
      className="space-y-3 py-6 text-center"
      role={error ? "alert" : "status"}
    >
      <p className="text-sm text-muted">
        {error
          ? "Unable to load current task information. Your draft is preserved."
          : "Loading task information..."}
      </p>

      {!isProcessing && (
        <div className="flex justify-center gap-3">
          {error && (
            <Button
              variant="outline"
              onClick={onRetry}
            >
              Try Again
            </Button>
          )}

          <Button
            variant="outline"
            onClick={onClose}
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

// ==========================================
// SCOPED TASK MANAGER
// ==========================================

export default function TaskManager() {
  const params = useSearchParams();
  const projectId = params.get("project") || "all";
  const taskId = params.get("task");
  const mine = params.get("view") === "mine" && projectId === "all";
  const deadline = params.get("deadline") === TASK_DEADLINE.OVERDUE
    ? TASK_DEADLINE.OVERDUE : "all";
  const {
    scopeKey,
    isManager,
  } = useTasks();

  return (
    <ScopedTaskManager
      key={JSON.stringify([scopeKey, isManager, taskId, deadline])}
      mine={mine}
      initialProject={projectId}
      initialTask={taskId}
      initialDeadline={deadline}
    />
  );
}

function ScopedTaskManager({ initialProject, initialTask, initialDeadline, mine }) {

  // ==========================================
  // PROVIDERS
  // ==========================================

  const {
    tasks,
    isManager,
    isLoading,
    error,
    refreshTasks,
    createTask,
    getProjectTaskAssignees,
    updateTask,
    updateTaskStatus,
    deleteTask,
  } = useTasks();

  const {
    projects,
    isLoading: isProjectsLoading,
    error: projectsError,
    refreshProjects,
  } = useProjects();

  const {
    showToast,
    dismissToast,
  } = useToast();

  // ==========================================
  // SEARCH, FILTER AND VIEW STATE
  // ==========================================

  const [search, setSearch] = useState("");

  const router = useRouter();
  const pathname = usePathname();
  const projectFilter = initialProject;
  function setProjectFilter(value) {
    const next = new URLSearchParams(window.location.search);
    next.delete("view");
    if (value === "all") next.delete("project");
    else next.set("project", value);
    router.push(pathname + (next.size ? `?${next}` : ""));
  }

  const [priorityFilter, setPriorityFilter] =
    useState("all");

  const [deadlineFilter, setDeadlineFilter] =
    useState(initialDeadline);

  const [sortBy, setSortBy] = useState(TASK_SORT.DEFAULT);

  const [view, setView] = useState("board");
  const deadlineToday = useTaskDeadlineDate();
  // ==========================================
  // DIALOG AND MUTATION STATE
  // ==========================================

  const [dialog, setDialog] = useState(null);

  const [selectedTaskId, setSelectedTaskId] =
    useState(null);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [processingTaskId, setProcessingTaskId] =
    useState(null);

  const processingRef = useRef(false);
  const lifetimeRef = useRef(null);
  const toastIdsRef = useRef([]);
  const managerRef = useRef(null);
  const returnFocusRef = useRef(null);
  const statusFocusRef = useRef(null);
  const handledInitialTask = useRef(false);

  useEffect(() => {
    if (!initialTask || handledInitialTask.current || isLoading || error) return;
    if (!tasks.some((task) => task.id === initialTask)) return;

    const timeoutId = setTimeout(() => {
      handledInitialTask.current = true;
      const triggers = managerRef.current?.querySelectorAll("button[data-task-focus]") ?? [];
      const trigger = Array.from(triggers).find(
        (button) => button.dataset.taskFocus === `details:${initialTask}` && button.getClientRects().length
      );
      if (trigger) returnFocusRef.current = { element: trigger, key: trigger.dataset.taskFocus };
      setSelectedTaskId(initialTask);
      setDialog("details");
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [initialTask, tasks, isLoading, error]);

  useLayoutEffect(() => {
    lifetimeRef.current = {};

    return () => {
      lifetimeRef.current = null;

      toastIdsRef.current.forEach(dismissToast);

      toastIdsRef.current = [];
    };
  }, [dismissToast]);

  // ==========================================
  // CURRENT TASK AND PROJECTS
  // ==========================================

  const selectedTask =
    !isLoading && !error
      ? tasks.find(
          (task) => task.id === selectedTaskId
        ) ?? null
      : null;

  const availableProjects =
    isManager &&
    !isProjectsLoading &&
    !projectsError
      ? projects
      : [];

  // ==========================================
  // PERMISSIONS
  // ==========================================

  const canManage =
    isManager &&
    !isLoading &&
    !error &&
    !isProjectsLoading &&
    !projectsError &&
    !isProcessing;

  const canCreate =
    canManage &&
    availableProjects.length > 0;

  const canEdit =
    canManage &&
    Boolean(selectedTask) &&
    availableProjects.some(
      (project) =>
        project.id === selectedTask?.projectId
    );

  const canDelete = canEdit;

  const dataPending =
    isLoading ||
    isProjectsLoading ||
    Boolean(error) ||
    Boolean(projectsError);

  // Status changes are available to authorized
  // visible tasks, not only workspace managers.

  const canChangeStatus =
    !isLoading &&
    !error &&
    !isProcessing &&
    (dialog === null || dialog === "details");

  const editTargetAvailable =
    Boolean(selectedTask) &&
    availableProjects.some(
      (project) =>
        project.id === selectedTask?.projectId
    );

  // ==========================================
  // FOCUS RESTORATION
  // ==========================================

  useEffect(() => {
    if (
      dialog ||
      dataPending ||
      isProcessing ||
      !returnFocusRef.current
    ) {
      return;
    }

    const pending = returnFocusRef.current;

    const frame = requestAnimationFrame(() => {
      if (returnFocusRef.current !== pending) {
        return;
      }

      const { element, key } = pending;

      const active = document.activeElement;

      if (
        document.querySelector("dialog[open]") ||
        (
          active !== document.body &&
          active !== element &&
          active?.getClientRects().length &&
          !active.closest("dialog:not([open])")
        )
      ) {
        returnFocusRef.current = null;
        return;
      }

      const triggers =
        managerRef.current?.querySelectorAll(
          "button[data-task-focus]"
        ) ?? [];

      const target = Array.from(triggers).find(
        (button) =>
          button.dataset.taskFocus === key &&
          !button.disabled &&
          button.getClientRects().length > 0
      );

      if (target) {
        returnFocusRef.current = {
          element: target,
          key,
        };

        if (active !== target) {
          target.focus({
            preventScroll: true,
          });
        }
      } else {
        returnFocusRef.current = null;

        // A deadline mutation can remove the original trigger from the view.
        if (deadlineFilter !== "all") {
          managerRef.current
            ?.querySelector('select[aria-label="Filter by deadline"]')
            ?.focus({ preventScroll: true });
        }
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [dialog, dataPending, isProcessing, tasks, deadlineFilter]);

  // A status update may move a card or replace the details selector.
  useEffect(() => {
    const pending = statusFocusRef.current;
    if (!pending || dataPending || isProcessing) return;
    if (pending.dialog !== dialog) {
      statusFocusRef.current = null;
      return;
    }

    const frame = requestAnimationFrame(() => {
      if (statusFocusRef.current !== pending) return;
      const active = document.activeElement;
      const inDetails = dialog === "details";
      if ((active !== document.body && active !== pending.element &&
          active?.getClientRects().length && !inDetails) ||
          (!inDetails && document.querySelector("dialog[open]"))) {
        statusFocusRef.current = null;
        return;
      }

      const selectors = managerRef.current?.querySelectorAll("select[data-task-status-focus]") ?? [];
      const target = Array.from(selectors).find((element) =>
        element.dataset.taskStatusFocus === pending.taskId &&
        Boolean(element.closest("dialog[open]")) === inDetails &&
        !element.disabled && element.getClientRects().length > 0
      );

      if (!target) {
        statusFocusRef.current = null;

        if (!inDetails && deadlineFilter !== "all") {
          managerRef.current
            ?.querySelector('select[aria-label="Filter by deadline"]')
            ?.focus({ preventScroll: true });
        }
        return;
      }

      statusFocusRef.current = { ...pending, element: target };
      if (active !== target) target.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [dialog, dataPending, isProcessing, tasks, deadlineFilter]);

  useEffect(() => {
    const releaseFocus = (event) => {
      const pending = statusFocusRef.current;
      // Enter can confirm a native select choice after the change event begins.
      const confirmingSelection = pending && processingRef.current &&
        event.type === "keydown" && event.key === "Enter" &&
        (event.target === document.body || event.target === pending.element);
      if (!confirmingSelection) statusFocusRef.current = null;
      if (!dialog) returnFocusRef.current = null;
    };

    document.addEventListener(
      "pointerdown",
      releaseFocus,
      true
    );

    document.addEventListener(
      "keydown",
      releaseFocus,
      true
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        releaseFocus,
        true
      );

      document.removeEventListener(
        "keydown",
        releaseFocus,
        true
      );
    };
  }, [dialog]);

  // ==========================================
  // DIALOG HANDLERS
  // ==========================================

  function resetDialog() {
    setDialog(null);
    setSelectedTaskId(null);
  }

  function closeDialog() {
    if (processingRef.current) {
      return;
    }

    resetDialog();
  }

  function rememberTrigger(element) {
    if (element?.dataset.taskFocus) {
      returnFocusRef.current = {
        element,
        key: element.dataset.taskFocus,
      };
    }
  }

  function openTaskDetails(taskId, trigger) {
    if (
      isLoading ||
      error ||
      processingRef.current
    ) {
      return;
    }

    const taskExists = tasks.some(
      (task) => task.id === taskId
    );

    if (taskExists) {
      rememberTrigger(trigger);

      setSelectedTaskId(taskId);
      setDialog("details");
    }
  }

  function openCreateDialog(event) {
    if (
      !canCreate ||
      processingRef.current
    ) {
      return;
    }

    rememberTrigger(event.currentTarget);

    setSelectedTaskId(null);
    setDialog("create");
  }

  function openEditDialog(taskId, trigger) {
    if (
      !canManage ||
      processingRef.current
    ) {
      return;
    }

    const task = tasks.find(
      (item) => item.id === taskId
    );

    if (!task) {
      return;
    }

    const projectExists =
      availableProjects.some(
        (project) =>
          project.id === task.projectId
      );

    if (!projectExists) {
      return;
    }

    rememberTrigger(trigger);

    setSelectedTaskId(taskId);
    setDialog("edit");
  }

  function openDeleteDialog(taskId, trigger) {
    if (
      !canManage ||
      processingRef.current
    ) {
      return;
    }

    const task = tasks.find(
      (item) => item.id === taskId
    );

    if (!task) {
      return;
    }

    const projectExists =
      availableProjects.some(
        (project) =>
          project.id === task.projectId
      );

    if (!projectExists) {
      return;
    }

    rememberTrigger(trigger);

    setSelectedTaskId(taskId);
    setDialog("delete");
  }

  function openMembersDialog(taskId, trigger) {
    if (
      !canManage ||
      processingRef.current
    ) {
      return;
    }

    const task = tasks.find(
      (item) => item.id === taskId
    );

    if (
      !task ||
      !availableProjects.some(
        (project) =>
          project.id === task.projectId
      )
    ) {
      return;
    }

    rememberTrigger(trigger);

    setSelectedTaskId(taskId);
    setDialog("members");
  }

  // ==========================================
  // MEMBER MANAGEMENT
  // ==========================================

  function handleMemberProcessingChange(
    processing
  ) {
    processingRef.current = processing;

    setIsProcessing(processing);
  }

  function notifyMemberChange(options) {
    if (!lifetimeRef.current) return;

    toastIdsRef.current = [
      ...toastIdsRef.current.slice(-2),
      showToast(options),
    ];
  }

  // ==========================================
  // SHARED TASK MUTATION
  // ==========================================

  async function runTaskMutation(
    operation,
    successTitle
  ) {
    if (processingRef.current) {
      throw taskMutationError(
        "rejected",
        "A task operation is already in progress."
      );
    }

    const lifetime = lifetimeRef.current;

    const isActive = () =>
      lifetime !== null &&
      lifetimeRef.current === lifetime;

    const assertActive = () => {
      if (!isActive()) {
        throw taskMutationError(
          "scope",
          "Task access is unavailable."
        );
      }
    };

    assertActive();

    processingRef.current = true;

    setIsProcessing(true);

    function notify(options) {
      if (!isActive()) return;

      toastIdsRef.current = [
        ...toastIdsRef.current.slice(-2),
        showToast(options),
      ];
    }

    try {
      await operation(assertActive);

      if (!isActive()) return;

      resetDialog();

      notify({
        type: "success",
        title: successTitle,
      });
    } catch (mutationError) {
      if (
        !isActive() ||
        mutationError?.code === "scope"
      ) {
        return;
      }

      if (
        mutationError?.code === "validation" ||
        mutationError?.fieldErrors
      ) {
        throw mutationError;
      }

      if (mutationError?.code === "conflict") {
        await refreshTasks();

        if (isActive()) {
          throw mutationError;
        }

        return;
      }

      if (mutationError?.code === "rejected") {
        throw mutationError;
      }

      resetDialog();

      if (
        mutationError?.code === "permission" ||
        mutationError?.code === "missing"
      ) {
        notify({
          type: "error",
          title: "Task unavailable",
          description:
            "The task or project is no longer accessible.",
        });
      } else if (
        mutationError?.code === "committed"
      ) {
        notify({
          type: "error",
          title: "Task change committed",
          description:
            "The current task information could not be loaded. Refresh and check your tasks.",
        });
      } else {
        notify({
          type: "error",
          title: "Unable to confirm task change",
          description:
            "Refresh and check your tasks before trying again.",
        });
      }

      await refreshTasks();
    } finally {
      processingRef.current = false;

      if (isActive()) {
        setIsProcessing(false);
      }
    }
  }

  // ==========================================
  // UPDATE TASK STATUS
  // ==========================================

  async function handleStatusChange(
    taskId,
    status,
    trigger
  ) {
    if (
      !canChangeStatus ||
      processingRef.current
    ) {
      return;
    }

    if (
      dialog === "details" &&
      taskId !== selectedTaskId
    ) {
      return;
    }

    const task = tasks.find(
      (item) => item.id === taskId
    );

    if (!task || task.status === status) {
      return;
    }

    if (trigger && (document.activeElement === trigger || document.activeElement === document.body)) {
      statusFocusRef.current = { taskId, dialog, element: trigger };
      if (!dialog) returnFocusRef.current = null;
    }

    const lifetime = lifetimeRef.current;

    const isActive = () =>
      lifetime !== null &&
      lifetimeRef.current === lifetime;

    const assertActive = () => {
      if (!isActive()) {
        throw taskMutationError(
          "scope",
          "Task access is unavailable."
        );
      }
    };

    if (!isActive()) {
      return;
    }

    processingRef.current = true;

    setIsProcessing(true);
    setProcessingTaskId(taskId);

    function notify(options) {
      if (!isActive()) return;

      toastIdsRef.current = [
        ...toastIdsRef.current.slice(-2),
        showToast(options),
      ];
    }

    try {
      // The provider and service validate access,
      // assignment, status and expected version.

      await updateTaskStatus(
        taskId,
        status,
        {
          expectedVersion: getTaskEditVersion(task),
          assertActive,
        }
      );

      // Preserve the Task Details modal.

      notify({
        type: "success",
        title: "Task status updated",
      });
    } catch (mutationError) {
      if (
        !isActive() ||
        mutationError?.code === "scope"
      ) {
        return;
      }

      const code = mutationError?.code;

      if (code === "conflict") {
        notify({
          type: "error",
          title: "Task has changed",
          description:
            "The latest task information will be loaded. Review it before trying again.",
        });
      } else if (
        code === "permission" ||
        code === "missing"
      ) {
        notify({
          type: "error",
          title: "Task unavailable",
          description:
            "The task or project is no longer accessible.",
        });
      } else if (code === "committed") {
        notify({
          type: "error",
          title: "Status change committed",
          description:
            "The updated task could not be loaded. Refresh and check its status.",
        });
      } else if (
        code === "rejected" ||
        code === "validation" ||
        mutationError?.fieldErrors
      ) {
        notify({
          type: "error",
          title: "Unable to update task status",
          description:
            mutationError.message ||
            "Check the task and try again.",
        });
      } else {
        notify({
          type: "error",
          title: "Unable to confirm status change",
          description:
            "Refresh and check your task before trying again.",
        });
      }

      // Refresh current data without
      // automatically repeating the mutation.

      if (isActive()) {
        try {
          await refreshTasks();
        } catch {
          // Retrieval errors are handled
          // by the TaskProvider.
        }
      }
    } finally {
      processingRef.current = false;

      if (isActive()) {
        setProcessingTaskId(null);
        setIsProcessing(false);
      }
    }
  }

  // ==========================================
  // CREATE TASK
  // ==========================================

  async function handleCreateTask(values, { assigneeIds }) {
    if (
      !canCreate ||
      processingRef.current
    ) {
      throw taskMutationError(
        "rejected",
        "Task creation is currently unavailable."
      );
    }

    if (
      !availableProjects.some(
        (project) =>
          project.id === values.projectId
      )
    ) {
      throw taskMutationError(
        "missing",
        "The selected project is no longer available."
      );
    }

    await runTaskMutation(
      (assertActive) =>
        createTask(values, { assertActive, assigneeIds }),
      "Task created"
    );
  }

  // ==========================================
  // UPDATE TASK
  // ==========================================

  async function handleUpdateTask(
    values,
    assignmentOptions
  ) {
    if (
      !canEdit ||
      !selectedTask ||
      processingRef.current
    ) {
      throw taskMutationError(
        "rejected",
        "Task editing is currently unavailable."
      );
    }

    if (
      values.projectId !== selectedTask.projectId
    ) {
      throw taskMutationError(
        "rejected",
        "The task project cannot be changed."
      );
    }

    await runTaskMutation(
      (assertActive) =>
        updateTask(
          selectedTask.id,
          values,
          {
            ...assignmentOptions,
            assertActive,
          }
        ),
      "Task updated"
    );
  }

  // ==========================================
  // DELETE TASK
  // ==========================================

  async function handleDeleteTask() {
    if (
      !canDelete ||
      !selectedTask ||
      processingRef.current
    ) {
      throw taskMutationError(
        "rejected",
        "This task is no longer available for deletion."
      );
    }

    const taskId = selectedTask.id;

    await runTaskMutation(
      async (assertActive) => {
        const result = await deleteTask(
          taskId,
          { assertActive }
        );

        if (
          !result?.success ||
          result.taskId !== taskId
        ) {
          throw taskMutationError(
            "uncertain",
            "Task deletion could not be confirmed."
          );
        }
      },
      "Task deleted"
    );
  }

  // ==========================================
  // AVAILABLE PROJECT FILTERS
  // ==========================================

  const projectMap = new Map(projects.map(({ id, name }) => [id, { id, name }]));

  for (const task of tasks) {
    if (!projectMap.has(task.projectId)) {
      projectMap.set(task.projectId, {
        id: task.projectId,
        name: task.projectName,
      });
    }
  }

  const filterProjects = Array.from(
    projectMap.values()
  ).sort((first, second) =>
    first.name.localeCompare(second.name)
  );

  const activeProjectFilter =
    projectFilter === "all" ||
    filterProjects.some(
      (project) => project.id === projectFilter
    )
      ? projectFilter
      : "all";

  // ==========================================
  // FILTER TASK COLLECTION
  // ==========================================

  const normalizedSearch =
    search.trim().toLowerCase();

  const { user } = useAuth();
  const filteredTasks = tasks.filter((task) => {
    if (mine && !task.assigneeIds?.includes(user?.id)) return false;
    const searchableText = [
      task.title,
      task.description,
      task.projectName,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      searchableText.includes(normalizedSearch);

    const matchesProject =
      activeProjectFilter === "all" ||
      task.projectId === activeProjectFilter;

    const matchesPriority =
      priorityFilter === "all" ||
      task.priority === priorityFilter;

    const matchesDeadline =
      deadlineFilter === "all" ||
      getTaskDeadlineInfo(task, deadlineToday).state === deadlineFilter;

    return (
      matchesSearch &&
      matchesProject &&
      matchesPriority &&
      matchesDeadline
    );
  });
  const sortedTasks = sortTasks(filteredTasks, sortBy);

  function retryTaskData() {
    void refreshTasks();
    void refreshProjects();
  }

  function clearFilters() {
    setSearch("");
    setProjectFilter("all");
    setPriorityFilter("all");
    setDeadlineFilter("all");
    setSortBy(TASK_SORT.DEFAULT);
  }

  // ==========================================
  // TASK MANAGEMENT INTERFACE
  // ==========================================

  return (
    <div
      ref={managerRef}
      className="min-w-0 space-y-6"
    >

      {/* Management toolbar */}

      {isManager && (
        <div className="flex justify-end">
          <Button
            icon={Plus}
            onClick={openCreateDialog}
            data-task-focus="create"
            disabled={!canCreate}
          >
            New Task
          </Button>
        </div>
      )}

      {/* Project availability */}

      {isManager && !isLoading && !error && (
        <>
          {isProjectsLoading ? (
            <p
              role="status"
              className="text-sm text-muted"
            >
              Loading available projects...
            </p>
          ) : projectsError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/20 bg-danger-soft p-3"
            >
              <p className="text-sm text-danger">
                Unable to load available projects.
              </p>

              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => refreshProjects()}
              >
                Retry
              </Button>
            </div>
          ) : availableProjects.length === 0 ? (
            <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft p-3">
              <CircleAlert
                size={18}
                className="mt-0.5 shrink-0 text-warning"
                aria-hidden="true"
              />

              <p className="text-sm text-muted">
                Create a project before creating
                your first task.
              </p>
            </div>
          ) : null}
        </>
      )}

      {/* Loading state */}

      {isLoading ? (
        <Card className="p-card">
          <div
            role="status"
            className="flex flex-col items-center justify-center gap-3 py-10"
          >
            <LoaderCircle
              size={28}
              className="animate-spin text-primary"
              aria-hidden="true"
            />

            <p className="text-sm text-muted">
              Loading tasks...
            </p>
          </div>
        </Card>
      ) : error ? (
        <Card className="p-card">
          <div
            role="alert"
            className="flex flex-col items-center gap-3 py-8 text-center"
          >
            <CircleAlert
              size={28}
              className="text-danger"
              aria-hidden="true"
            />

            <h3 className="font-semibold text-foreground">
              Unable to load tasks
            </h3>

            <p className="max-w-full wrap-break-word text-sm text-muted">
              {error}
            </p>

            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={() => refreshTasks()}
            >
              Try Again
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Search and filters */}

          <TaskToolbar
            search={search}
            projectFilter={activeProjectFilter}
            priorityFilter={priorityFilter}
            deadlineFilter={deadlineFilter}
            sortBy={sortBy}
            view={view}
            projects={filterProjects}
            totalCount={tasks.length}
            filteredCount={filteredTasks.length}
            onSearchChange={setSearch}
            onProjectChange={setProjectFilter}
            onPriorityChange={setPriorityFilter}
            onDeadlineChange={setDeadlineFilter}
            onSortChange={setSortBy}
            onViewChange={setView}
            onClearFilters={clearFilters}
          />
          <details className="rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <summary className="cursor-pointer font-medium">Task summary</summary>
            <div className="mt-2"><TaskStatistics tasks={tasks} deadlineToday={deadlineToday} /></div>
          </details>

          {tasks.length === 0 ? (

            /* Empty task collection */

            <Card className="p-card">
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <div className="flex size-14 items-center justify-center rounded-xl bg-neutral-soft">
                  <ListTodo
                    size={28}
                    className="text-muted"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="font-semibold text-foreground">
                  {isManager
                    ? "No tasks yet"
                    : "No assigned tasks"}
                </h3>

                <p className="max-w-sm text-sm text-muted">
                  {isManager
                    ? "Create your first task to start organizing your project."
                    : "Tasks assigned to you will appear here."}
                </p>

                {isManager && (
                  <Button
                    icon={Plus}
                    onClick={openCreateDialog}
                    data-task-focus="create"
                    disabled={!canCreate}
                  >
                    Create First Task
                  </Button>
                )}
              </div>
            </Card>
          ) : filteredTasks.length === 0 ? (

            /* No matching tasks */

            <Card className="p-card">
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <SearchX
                  size={32}
                  className="text-muted"
                  aria-hidden="true"
                />

                <h3 className="font-semibold text-foreground">
                  No matching tasks
                </h3>

                <p className="text-sm text-muted">
                  Try changing your search or filters.
                </p>

                <Button
                  variant="outline"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              </div>
            </Card>
          ) : view === "board" ? (

            /* Kanban Board */

            <TaskBoard
              tasks={sortedTasks}
              deadlineToday={deadlineToday}
              isManager={isManager}
              actionsDisabled={!canManage}
              statusDisabled={!canChangeStatus}
              processingTaskId={processingTaskId}
              onStatusChange={handleStatusChange}
              onOpenTask={openTaskDetails}
              onEditTask={openEditDialog}
              onManageAssignees={openMembersDialog}
              onDeleteTask={openDeleteDialog}
            />
          ) : (

            /* Task List */

            <TaskList
              tasks={sortedTasks}
              deadlineToday={deadlineToday}
              isManager={isManager}
              actionsDisabled={!canManage}
              statusDisabled={!canChangeStatus}
              processingTaskId={processingTaskId}
              onStatusChange={handleStatusChange}
              onOpenTask={openTaskDetails}
              onEditTask={openEditDialog}
              onManageAssignees={openMembersDialog}
              onDeleteTask={openDeleteDialog}
            />
          )}
        </>
      )}

      {/* Task Details Modal */}

      <TaskDetailsModal
        open={dialog === "details"}
        task={selectedTask}
        selectedTaskId={selectedTaskId}
        deadlineToday={deadlineToday}
        isLoading={isLoading}
        error={error}
        isManager={isManager}
        canEdit={canEdit}
        canDelete={canDelete}
        canManageAssignees={canEdit}
        statusDisabled={!canChangeStatus}
        processingTaskId={processingTaskId}
        onStatusChange={handleStatusChange}
        onManageAssignees={openMembersDialog}
        onEdit={openEditDialog}
        onDelete={openDeleteDialog}
        onClose={closeDialog}
      />

      {/* Task Members Modal */}

      {isManager && dialog === "members" && (
        <TaskMembersModal
          open
          taskId={selectedTaskId}
          onClose={closeDialog}
          onProcessingChange={handleMemberProcessingChange}
          onNotify={notifyMemberChange}
        />
      )}

      {/* Create Task Modal */}

      {isManager && dialog === "create" && (
        <Modal
          open
          onClose={closeDialog}
          title="Create New Task"
          size="lg"
          dismissalLocked={isProcessing}
        >
          {dataPending && (
            <TaskDataNotice
              error={error || projectsError}
              onRetry={retryTaskData}
              onClose={closeDialog}
              isProcessing={isProcessing}
            />
          )}

          <TaskForm
            mode="create"
            projects={availableProjects}
            loadAssignees={getProjectTaskAssignees}
            onSubmit={handleCreateTask}
            onCancel={closeDialog}
            isProcessing={isProcessing}
            isSuspended={dataPending}
          />
        </Modal>
      )}

      {/* Edit Task Modal */}

      {isManager && dialog === "edit" && (
        <Modal
          open
          onClose={closeDialog}
          title="Edit Task"
          size="lg"
          dismissalLocked={isProcessing}
        >
          {dataPending ? (
            <TaskDataNotice
              error={error || projectsError}
              onRetry={retryTaskData}
              onClose={closeDialog}
              isProcessing={isProcessing}
            />
          ) : !editTargetAvailable && (
            <div
              role="alert"
              className="space-y-3 py-6 text-center"
            >
              <h3 className="font-semibold text-foreground">
                Task unavailable
              </h3>

              <p className="text-sm text-muted">
                This task has been removed or
                is no longer accessible.
              </p>

              <Button
                variant="outline"
                onClick={closeDialog}
                disabled={isProcessing}
              >
                Close
              </Button>
            </div>
          )}

          {(dataPending || editTargetAvailable) && (
            <TaskForm
              key={selectedTaskId}
              mode="edit"
              projects={availableProjects}
              loadAssignees={getProjectTaskAssignees}
              initialValues={selectedTask}
              onSubmit={handleUpdateTask}
              onCancel={closeDialog}
              isProcessing={isProcessing}
              isSuspended={dataPending}
            />
          )}
        </Modal>
      )}

      {/* Delete Task Confirmation */}

      {isManager && dialog === "delete" && (
        <ConfirmDialog
          key={selectedTaskId}
          open
          onClose={closeDialog}
          onConfirm={handleDeleteTask}
          confirmDisabled={!canDelete}
          getErrorMessage={(error) =>
            error.message ||
            "Unable to delete the task."
          }
          title="Delete Task"
          description={
            isProcessing
              ? "Task deletion is being processed."
              : dataPending
                ? "Task information is being refreshed. Please wait or cancel."
                : selectedTask && editTargetAvailable
                  ? 'Are you sure you want to delete "' +
                    selectedTask.title +
                    '"? This action cannot be undone. All assignments associated with this task will also be removed.'
                  : "The selected task is no longer available for deletion."
          }
          confirmText="Delete Task"
          cancelText="Cancel"
          variant="danger"
        />
      )}
    </div>
  );
}
