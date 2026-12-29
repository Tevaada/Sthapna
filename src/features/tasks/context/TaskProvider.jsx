
"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import { useAuth } from "@/features/auth/context/AuthProvider";

import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";

import * as taskService from "../services/taskService";

import {
  canManageTasks,
} from "../utils/taskPermissions";

import {
  taskMutationError,
} from "../utils/taskMutationError";

import {
  PROJECT_STORAGE_KEY,
  WORKSPACE_PROJECT_CHANGE_EVENT,
} from "@/features/projects/storage/projectStorage";

import {
  TASK_STORAGE_KEY,
} from "../storage/taskStorage";

// ==========================================
// CONTEXT AND INITIAL STATE
// ==========================================

const TaskContext = createContext(null);

const EMPTY_TASKS = Object.freeze([]);

const INITIAL_STATE = {
  scopeKey: null,
  tasks: EMPTY_TASKS,
  status: "loading",
  error: "",
};

// ==========================================
// TASK PROVIDER
// ==========================================

export function TaskProvider({
  workspaceId,
  children,
}) {
  const {
    user,
    isInitializing,
  } = useAuth();

  const {
    getWorkspaceById,
  } = useWorkspaces();

  const membership =
    getWorkspaceById(workspaceId)?.membership;

  const scopeKey =
    user && membership
      ? JSON.stringify([
          user.id,
          user.role,
          workspaceId,
          membership.id,
          membership.role,
        ])
      : null;

  const [state, setState] =
    useState(INITIAL_STATE);

  const requestRef = useRef(0);
  const currentScopeRef = useRef(null);
  const latestLoadRef = useRef(null);
  const currentTasksRef = useRef(EMPTY_TASKS);

  // ==========================================
  // SCOPE LIFECYCLE
  // ==========================================

  useLayoutEffect(() => {
    currentScopeRef.current = scopeKey
      ? { key: scopeKey }
      : null;

    return () => {
      currentScopeRef.current = null;
      latestLoadRef.current = null;
      currentTasksRef.current = EMPTY_TASKS;
      requestRef.current += 1;
    };
  }, [scopeKey]);

  // ==========================================
  // TASK LOADING
  // ==========================================

  const loadTasks = useCallback(
    (retrieve) => {
      const scope = currentScopeRef.current;

      if (
        !user ||
        !scopeKey ||
        scope?.key !== scopeKey
      ) {
        return;
      }

      const requestId = ++requestRef.current;

      currentTasksRef.current = EMPTY_TASKS;

      setState({
        scopeKey,
        tasks: EMPTY_TASKS,
        status: "loading",
        error: "",
      });

      const pending = (async () => {
        try {
          const result = await retrieve(
            user,
            workspaceId
          );

          if (
            requestId !== requestRef.current ||
            currentScopeRef.current !== scope
          ) {
            return;
          }

          const tasks = result.tasks.length
            ? result.tasks
            : EMPTY_TASKS;

          currentTasksRef.current = tasks;

          setState({
            scopeKey,
            tasks,
            status: "success",
            error: "",
          });
        } catch (error) {
          if (
            requestId !== requestRef.current ||
            currentScopeRef.current !== scope
          ) {
            return;
          }

          currentTasksRef.current =
            EMPTY_TASKS;

          setState({
            scopeKey,
            tasks: EMPTY_TASKS,
            status: "error",
            error:
              error.message ||
              "Unable to load tasks.",
          });
        }
      })();

      latestLoadRef.current = pending;

      return pending;
    },
    [user, workspaceId, scopeKey]
  );

  // ==========================================
  // REFRESH TASKS
  // ==========================================

  const refreshTasks = useCallback(
    (options = {}) =>
      loadTasks((user, id) =>
        taskService.getWorkspaceTasks(
          user,
          id,
          options
        )
      ),
    [loadTasks]
  );

  useEffect(() => {
    if (!scopeKey || isInitializing) {
      return;
    }

    const timeoutId = setTimeout(() => {
      void refreshTasks();
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      requestRef.current += 1;
    };
  }, [
    scopeKey,
    isInitializing,
    refreshTasks,
  ]);

  // ==========================================
  // CONFIRMED SYNCHRONIZATION
  // ==========================================

  const synchronizeTasks = useCallback(() => {
    if (
      !scopeKey ||
      currentScopeRef.current?.key !== scopeKey
    ) {
      return;
    }

    return loadTasks(
      taskService.getConfirmedWorkspaceTasksSnapshot
    );
  }, [scopeKey, loadTasks]);

  useEffect(() => {
    function handleStorage(event) {
      if (
        event.storageArea ===
          window.localStorage &&
        (
          event.key === TASK_STORAGE_KEY ||
          event.key === PROJECT_STORAGE_KEY ||
          event.key === "sthapna_workspace_data" ||
          event.key === null
        )
      ) {
        void synchronizeTasks();
      }
    }

    function handleVisibilityChange() {
      if (
        document.visibilityState === "visible"
      ) {
        void synchronizeTasks();
      }
    }

    window.addEventListener(
      "storage",
      handleStorage
    );

    window.addEventListener(
      WORKSPACE_PROJECT_CHANGE_EVENT,
      synchronizeTasks
    );

    window.addEventListener(
      "focus",
      synchronizeTasks
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );

      window.removeEventListener(
        WORKSPACE_PROJECT_CHANGE_EVENT,
        synchronizeTasks
      );

      window.removeEventListener(
        "focus",
        synchronizeTasks
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [synchronizeTasks]);

  // ==========================================
  // ACCESS PROTECTION
  // ==========================================

  const requireTaskAccess = useCallback(
    (expectedScope) => {
      const scope = currentScopeRef.current;

      if (
        !user ||
        !scopeKey ||
        scope?.key !== scopeKey ||
        (
          expectedScope &&
          scope !== expectedScope
        )
      ) {
        throw taskMutationError(
          "scope",
          "Task access is unavailable."
        );
      }

      return scope;
    },
    [user, scopeKey]
  );

  // ==========================================
  // WAIT FOR LATEST CONFIRMED LOAD
  // ==========================================

  const waitForLatestLoad = useCallback(
    async (scope) => {
      let pending;

      do {
        requireTaskAccess(scope);

        pending = latestLoadRef.current;

        await pending;
      } while (
        pending !== latestLoadRef.current
      );

      requireTaskAccess(scope);
    },
    [requireTaskAccess]
  );

  // ==========================================
  // READ SINGLE TASK
  // ==========================================

  const getTask = useCallback(
    async (taskId, options = {}) => {
      const scope = requireTaskAccess();

      const requestId = requestRef.current;

      const task = await taskService.getTask(
        user,
        workspaceId,
        taskId,
        options
      );

      requireTaskAccess(scope);

      if (requestId === requestRef.current) {
        return task;
      }

      await waitForLatestLoad(scope);

      const current =
        currentTasksRef.current.find(
          (item) => item.id === taskId
        );

      if (!current) {
        throw new Error(
          "Task access is unavailable."
        );
      }

      return current;
    },
    [
      user,
      workspaceId,
      requireTaskAccess,
      waitForLatestLoad,
    ]
  );

  const getTaskActivities = useCallback(
    async (taskId, options = {}) => {
        const scope = requireTaskAccess();

        const assertActive = () => {
          requireTaskAccess(scope);
          options.assertActive?.();
        };

        while (true) {
          await waitForLatestLoad(scope);

          assertActive();

          const requestId = requestRef.current;

          if (
            !currentTasksRef.current.some(
              (task) => task.id === taskId
            )
          ) {
            throw taskMutationError(
              "permission",
              "Task access is unavailable."
            );
          }

          const activities =
            await taskService.getTaskActivities(
              user,
              workspaceId,
              taskId,
              {
                ...options,
                assertActive,
              }
            );

          assertActive();

          if (requestId === requestRef.current) {
            return activities;
          }
        }
      },
      [
        user,
        workspaceId,
        requireTaskAccess,
        waitForLatestLoad,
      ]
  );

  const getTaskSubmissions = useCallback(
    async (taskId, options = {}) => {
      const scope = requireTaskAccess();
      const assertActive = () => {
        requireTaskAccess(scope);
        options.assertActive?.();
      };

      while (true) {
        await waitForLatestLoad(scope);
        assertActive();
        const requestId = requestRef.current;

        if (!currentTasksRef.current.some((task) => task.id === taskId)) {
          throw taskMutationError("permission", "Task access is unavailable.");
        }

        const result = await taskService.getTaskSubmissions(
          user, workspaceId, taskId, { ...options, assertActive }
        );

        assertActive();
        if (requestId === requestRef.current) return result;
      }
    },
    [user, workspaceId, requireTaskAccess, waitForLatestLoad]
  );

  const submitTask = useCallback(
    async (taskId, input, options = {}) => {
      const scope = requireTaskAccess();
      const assertActive = () => {
        requireTaskAccess(scope);
        options.assertActive?.();
      };

      await waitForLatestLoad(scope);
      assertActive();

      if (!currentTasksRef.current.some((task) => task.id === taskId)) {
        throw taskMutationError("permission", "Task access is unavailable.");
      }

      const result = await taskService.submitTask(
        user, workspaceId, taskId, input, { ...options, assertActive }
      );

      try {
        assertActive();
        await waitForLatestLoad(scope);
        assertActive();

        if (!currentTasksRef.current.some((task) => task.id === taskId)) {
          throw new Error("Task access is unavailable.");
        }

        return result;
      } catch {
        throw taskMutationError(
          "committed",
          "Your submission was saved, but current task access could not be confirmed."
        );
      }
    },
    [user, workspaceId, requireTaskAccess, waitForLatestLoad]
  );

  const reviewTaskSubmission = useCallback(
    async (taskId, submissionId, input, options = {}) => {
      const scope = requireTaskAccess();
      const assertActive = () => {
        requireTaskAccess(scope);
        options.assertActive?.();
      };

      await waitForLatestLoad(scope);
      assertActive();

      if (!currentTasksRef.current.some((task) => task.id === taskId)) {
        throw taskMutationError("permission", "Task access is unavailable.");
      }

      const result = await taskService.reviewTaskSubmission(
        user, workspaceId, taskId, submissionId, input, { ...options, assertActive }
      );

      try {
        assertActive();
        await waitForLatestLoad(scope);
        assertActive();
        if (!currentTasksRef.current.some((task) => task.id === taskId)) {
          throw new Error("Task access is unavailable.");
        }
        return result;
      } catch {
        throw taskMutationError(
          "committed",
          "The review was saved, but current task access could not be confirmed."
        );
      }
    },
    [user, workspaceId, requireTaskAccess, waitForLatestLoad]
  );

  const getTaskSubmissionAttachment = useCallback(
    async (taskId, submissionId, attachmentId, options = {}) => {
      const scope = requireTaskAccess();
      const assertActive = () => {
        requireTaskAccess(scope);
        options.assertActive?.();
      };

      while (true) {
        await waitForLatestLoad(scope);
        assertActive();
        const requestId = requestRef.current;

        if (!currentTasksRef.current.some((task) => task.id === taskId)) {
          throw taskMutationError("permission", "Attachment access is unavailable.");
        }

        const attachment = await taskService.getTaskSubmissionAttachment(
          user, workspaceId, taskId, submissionId, attachmentId,
          { ...options, assertActive }
        );

        assertActive();
        if (requestId === requestRef.current) return attachment;
      }
    },
    [user, workspaceId, requireTaskAccess, waitForLatestLoad]
  );

  // ==========================================
  // EXISTING MUTATION HANDLER
  // ==========================================

  const runMutation = useCallback(
    async (operation, options) => {
      const scope = requireTaskAccess();

      const result = await operation({
        ...options,

        assertActive() {
          requireTaskAccess(scope);
          options.assertActive?.();
        },
      });

      try {
        requireTaskAccess(scope);
        await waitForLatestLoad(scope);
        requireTaskAccess(scope);
      } catch {
        throw taskMutationError(
          "committed",
          "Task operation was committed, but current task access could not be confirmed."
        );
      }

      if (result?.id) {
        const current =
          currentTasksRef.current.find(
            (task) => task.id === result.id
          );

        if (!current) {
          throw taskMutationError(
            "committed",
            "Task operation was committed, but current task access is unavailable."
          );
        }

        return current;
      }

      return result;
    },
    [
      requireTaskAccess,
      waitForLatestLoad,
    ]
  );

  // ==========================================
  // CREATE TASK
  // ==========================================

  const getProjectTaskAssignees = useCallback(async (projectId) => {
    const scope = requireTaskAccess();
    const members = await taskService.getProjectTaskAssignees(user, workspaceId, projectId);
    requireTaskAccess(scope);
    return members;
  }, [user, workspaceId, requireTaskAccess]);

  const createTask = useCallback(
    (taskData, options = {}) =>
      runMutation(
        (mutationOptions) =>
          taskService.createTask(
            user,
            workspaceId,
            taskData,
            mutationOptions
          ),
        options
      ),
    [user, workspaceId, runMutation]
  );

  // ==========================================
  // UPDATE TASK
  // ==========================================

  const updateTask = useCallback(
    (taskId, taskData, options = {}) =>
      runMutation(
        (mutationOptions) =>
          taskService.updateTask(
            user,
            workspaceId,
            taskId,
            taskData,
            mutationOptions
          ),
        options
      ),
    [user, workspaceId, runMutation]
  );

  // ==========================================
  // UPDATE TASK STATUS
  // ==========================================

  const updateTaskStatus = useCallback(
  async (taskId, status, options = {}) => {
    const scope = requireTaskAccess();

    // Wait for the latest authorized task collection.

    await waitForLatestLoad(scope);

    requireTaskAccess(scope);

    options.assertActive?.();

    // Retrieve the current task.

    const currentTask =
      currentTasksRef.current.find(
        (task) => task.id === taskId
      );

    if (!currentTask) {
      throw taskMutationError(
        "missing",
        "The task is unavailable or you no longer have access to it."
      );
    }

    // Execute the status update.

    const result = await runMutation(
      (mutationOptions) =>
        taskService.updateTaskStatus(
          user,
          workspaceId,
          taskId,
          status,
          mutationOptions
        ),
      options
    );

    // Verify that the original scope is still active.

    requireTaskAccess(scope);

    options.assertActive?.();

    // Verify the confirmed task response.

    if (!result || result.id !== taskId) {
      throw taskMutationError(
        "committed",
        "The status operation completed, but the current task could not be confirmed."
      );
    }

    // Detect changes made by another operation.

    if (result.status !== status) {
      throw taskMutationError(
        "committed",
        "The current task status differs from the requested status. Review the latest task information."
      );
    }

    return result;
  },
  [
    user,
    workspaceId,
    requireTaskAccess,
    waitForLatestLoad,
    runMutation,
  ]
);

  // ==========================================
  // DELETE TASK
  // ==========================================

  const deleteTask = useCallback(
    (taskId, options = {}) =>
      runMutation(
        (mutationOptions) =>
          taskService.deleteTask(
            user,
            workspaceId,
            taskId,
            mutationOptions
          ),
        options
      ),
    [user, workspaceId, runMutation]
  );

  // ==========================================
  // TASK MEMBER MANAGEMENT ACCESS
  // ==========================================

  const requireTaskMemberAccess = useCallback(
    (expectedScope) => {
      const scope =
        requireTaskAccess(expectedScope);

      if (
        !canManageTasks(
          user,
          membership,
          workspaceId
        )
      ) {
        throw taskMutationError(
          "permission",
          "You do not have permission to manage task members."
        );
      }

      return scope;
    },
    [
      user,
      membership,
      workspaceId,
      requireTaskAccess,
    ]
  );

  // ==========================================
  // CONFIRMED TASK MEMBER RETRIEVAL
  // ==========================================

  const readTaskMembers = useCallback(
    async (
      taskId,
      retrieve,
      options = {},
      expectedScope
    ) => {
      const scope =
        requireTaskMemberAccess(
          expectedScope
        );

      const readOptions = {
        ...options,

        assertActive() {
          requireTaskMemberAccess(scope);
          options.assertActive?.();
        },
      };

      await waitForLatestLoad(scope);

      let requestId = requestRef.current;

      let result = await retrieve(
        user,
        workspaceId,
        taskId,
        readOptions
      );

      requireTaskMemberAccess(scope);

      // If synchronization occurred during
      // retrieval, obtain a newer snapshot.

      while (
        requestId !== requestRef.current
      ) {
        await waitForLatestLoad(scope);

        requestId = requestRef.current;

        result =
          await taskService.getConfirmedTaskMembersSnapshot(
            user,
            workspaceId,
            taskId,
            readOptions
          );

        requireTaskMemberAccess(scope);
      }

      if (result?.taskId !== taskId) {
        throw taskMutationError(
          "rejected",
          "Unable to confirm the task member collection."
        );
      }

      return result;
    },
    [
      user,
      workspaceId,
      requireTaskMemberAccess,
      waitForLatestLoad,
    ]
  );

  // ==========================================
  // READ TASK MEMBERS
  // ==========================================

  const getTaskMembers = useCallback(
    (taskId, options = {}) =>
      readTaskMembers(
        taskId,
        taskService.getTaskMembers,
        options
      ),
    [readTaskMembers]
  );

  // ==========================================
  // READ CONFIRMED MEMBER SNAPSHOT
  // ==========================================

  const getTaskMembersSnapshot = useCallback(
    (taskId, options = {}) =>
      readTaskMembers(
        taskId,
        taskService.getConfirmedTaskMembersSnapshot,
        options
      ),
    [readTaskMembers]
  );

  // ==========================================
  // TASK MEMBER MUTATION HANDLER
  // ==========================================

  const runTaskMemberMutation = useCallback(
    async (
      taskId,
      operation,
      options = {}
    ) => {
      const scope =
        requireTaskMemberAccess();

      const result = await runMutation(
        operation,
        {
          ...options,

          assertActive() {
            requireTaskMemberAccess(scope);
            options.assertActive?.();
          },
        }
      );

      requireTaskMemberAccess(scope);

      if (
        !result?.success ||
        result.taskId !== taskId
      ) {
        throw taskMutationError(
          "uncertain",
          "The assignment operation could not be confirmed."
        );
      }

      // The mutation has committed.
      // Retrieve the latest authorized
      // member collection.

      let currentMembers;

      try {
        currentMembers =
          await readTaskMembers(
            taskId,
            taskService.getConfirmedTaskMembersSnapshot,
            {
              assertActive:
                options.assertActive,
            },
            scope
          );
      } catch (error) {
        requireTaskMemberAccess(scope);

        options.assertActive?.();

        if (
          error?.code === "scope" ||
          error?.code === "permission"
        ) {
          throw error;
        }

        throw taskMutationError(
          "committed",
          "The assignment operation was committed, but the current member collection could not be retrieved."
        );
      }

      requireTaskMemberAccess(scope);

      options.assertActive?.();

      // Preserve confirmed mutation metadata
      // without returning an outdated
      // member collection.

      return {
        success: true,
        taskId: result.taskId,
        projectId: result.projectId,

        ...(result.assignedUserId !==
          undefined && {
          assignedUserId:
            result.assignedUserId,
          assignmentId:
            result.assignment?.id,
        }),

        ...(result.removedUserId !==
          undefined && {
          removedUserId:
            result.removedUserId,
          removedAssignmentId:
            result.removedAssignmentId,
        }),

        ...currentMembers,
      };
    },
    [
      requireTaskMemberAccess,
      runMutation,
      readTaskMembers,
    ]
  );

  // ==========================================
  // ASSIGN TASK MEMBER
  // ==========================================

  const assignTaskMember = useCallback(
    (
      taskId,
      targetUserId,
      options = {}
    ) =>
      runTaskMemberMutation(
        taskId,
        (mutationOptions) =>
          taskService.assignTaskMember(
            user,
            workspaceId,
            taskId,
            targetUserId,
            mutationOptions
          ),
        options
      ),
    [
      user,
      workspaceId,
      runTaskMemberMutation,
    ]
  );

  // ==========================================
  // REMOVE TASK MEMBER
  // ==========================================

  const removeTaskMember = useCallback(
    (
      taskId,
      targetUserId,
      options = {}
    ) =>
      runTaskMemberMutation(
        taskId,
        (mutationOptions) =>
          taskService.removeTaskMember(
            user,
            workspaceId,
            taskId,
            targetUserId,
            mutationOptions
          ),
        options
      ),
    [
      user,
      workspaceId,
      runTaskMemberMutation,
    ]
  );

  useEffect(() => {
    if (!scopeKey || isInitializing) return;

    function cleanupAttachments() {
      void taskService.cleanupTaskSubmissionAttachments().catch(() => {
        // Retry during the next synchronization.
      });
    }

    function handleStorage(event) {
      if (
        event.storageArea === window.localStorage &&
        (event.key === TASK_STORAGE_KEY || event.key === null)
      ) {
        cleanupAttachments();
      }
    }

    const timeoutId = setTimeout(cleanupAttachments, 0);
    window.addEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, cleanupAttachments);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", cleanupAttachments);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, cleanupAttachments);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", cleanupAttachments);
    };
  }, [scopeKey, isInitializing]);

  // ==========================================
  // DERIVED STATE
  // ==========================================

  const tasks =
    scopeKey && state.scopeKey === scopeKey
      ? state.tasks
      : EMPTY_TASKS;

  const isManager =
    Boolean(scopeKey) &&
    canManageTasks(
      user,
      membership,
      workspaceId
    );

  const isLoading =
    isInitializing ||
    Boolean(
      scopeKey &&
      (
        state.scopeKey !== scopeKey ||
        state.status === "loading"
      )
    );

  const error =
    scopeKey && state.scopeKey === scopeKey
      ? state.error
      : "";

  // ==========================================
  // TASK SELECTORS
  // ==========================================

  const getTaskById = useCallback(
    (taskId) =>
      scopeKey &&
      currentScopeRef.current?.key === scopeKey
        ? currentTasksRef.current.find(
            (task) => task.id === taskId
          ) ?? null
        : null,
    [scopeKey]
  );

  const getTasksByProjectId = useCallback(
    (projectId) => {
      if (
        !scopeKey ||
        currentScopeRef.current?.key !== scopeKey
      ) {
        return EMPTY_TASKS;
      }

      const matches =
        currentTasksRef.current.filter(
          (task) =>
            task.projectId === projectId
        );

      return matches.length
        ? matches
        : EMPTY_TASKS;
    },
    [scopeKey]
  );

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = useMemo(
    () => ({
      scopeKey,
      workspaceId,

      tasks,
      isManager,
      isLoading,
      error,

      refreshTasks,
      synchronizeTasks,

      getTask,
      getTaskActivities,
      getTaskSubmissions,
      submitTask,
      reviewTaskSubmission,
      getTaskSubmissionAttachment,
      getTaskById,
      getTasksByProjectId,

      createTask,
      getProjectTaskAssignees,
      updateTask,
      updateTaskStatus,
      deleteTask,

      getTaskMembers,
      getTaskMembersSnapshot,
      assignTaskMember,
      removeTaskMember,
    }),
    [
      scopeKey,
      workspaceId,

      tasks,
      isManager,
      isLoading,
      error,

      refreshTasks,
      synchronizeTasks,

      getTask,
      getTaskActivities,
      getTaskSubmissions,
      submitTask,
      reviewTaskSubmission,
      getTaskSubmissionAttachment,
      getTaskById,
      getTasksByProjectId,

      createTask,
      getProjectTaskAssignees,
      updateTask,
      updateTaskStatus,
      deleteTask,

      getTaskMembers,
      getTaskMembersSnapshot,
      assignTaskMember,
      removeTaskMember,
    ]
  );

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  );
}

// ==========================================
// CUSTOM TASK HOOK
// ==========================================

export function useTasks() {
  const context = useContext(TaskContext);

  if (!context) {
    throw new Error(
      "useTasks must be used within a TaskProvider."
    );
  }

  return context;
}
