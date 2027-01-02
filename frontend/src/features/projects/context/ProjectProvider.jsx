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

import * as projectService from "../services/persistentProjectService";

import * as projectMemberService from "../services/projectMemberService";

import {
  PROJECT_STORAGE_KEY,
  WORKSPACE_PROJECT_CHANGE_EVENT,
} from "../storage/projectStorage";

import {
  TASK_STORAGE_KEY,
} from "@/features/tasks/storage/taskStorage";

import {
  getDashboardDataAsync,
} from "@/features/dashboard/services/dashboardService";

const ProjectContext = createContext(null);

const EMPTY_PROJECTS = Object.freeze([]);

const INITIAL_STATE = {
  scopeKey: null,
  dashboard: null,
  status: "loading",
  error: "",
};

// ==========================================
// PROJECT PROVIDER
// ==========================================

export function ProjectProvider({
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

  const workspaceResult =
    getWorkspaceById(workspaceId);

  const membership =
    workspaceResult?.membership;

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

  // ==========================================
  // SCOPE LIFECYCLE
  // ==========================================

  useLayoutEffect(() => {
    currentScopeRef.current = scopeKey;

    return () => {
      currentScopeRef.current = null;

      requestRef.current += 1;
    };
  }, [scopeKey]);

  // ==========================================
  // REFRESH PROJECTS
  // ==========================================

  const refreshProjects = useCallback(
    async () => {
      if (
        !user ||
        !scopeKey ||
        currentScopeRef.current !== scopeKey
      ) {
        return;
      }

      const requestId = ++requestRef.current;

      setState((previous) => ({
        scopeKey,

        dashboard:
          previous.scopeKey === scopeKey
            ? previous.dashboard
            : null,

        status: "loading",
        error: "",
      }));

      try {
        const dashboard =
          await getDashboardDataAsync(
            { id: workspaceId },
            user
          );

        if (
          requestId !== requestRef.current ||
          currentScopeRef.current !== scopeKey
        ) {
          return;
        }

        setState({
          scopeKey,
          dashboard,
          status: "success",
          error: "",
        });
      } catch (error) {
        if (
          requestId !== requestRef.current ||
          currentScopeRef.current !== scopeKey
        ) {
          return;
        }

        setState({
          scopeKey,
          dashboard: null,
          status: "error",

          error:
            error.message ||
            "Unable to load projects.",
        });
      }
    },
    [user, workspaceId, scopeKey]
  );

  // ==========================================
  // INITIAL PROJECT LOADING
  // ==========================================

  useEffect(() => {
    if (!scopeKey || isInitializing) {
      return;
    }

    const timeoutId = setTimeout(() => {
      void refreshProjects();
    }, 0);

    return () => {
      clearTimeout(timeoutId);

      requestRef.current += 1;
    };
  }, [
    scopeKey,
    isInitializing,
    refreshProjects,
  ]);

  // ==========================================
  // PROJECT AND TASK SYNCHRONIZATION
  // ==========================================

  const synchronizeProjects = useCallback(() => {
    if (
      !scopeKey ||
      currentScopeRef.current !== scopeKey
    ) {
      return;
    }

    return refreshProjects();
  }, [
    scopeKey,
    refreshProjects,
  ]);

  useEffect(() => {
    function handleStorage(event) {
      if (
        event.storageArea === window.localStorage &&
        (
          event.key === PROJECT_STORAGE_KEY ||
          event.key === TASK_STORAGE_KEY ||
          event.key === "sthapna_workspace_data" ||
          event.key === null
        )
      ) {
        void synchronizeProjects();
      }
    }

    function handleVisibilityChange() {
      if (
        document.visibilityState === "visible"
      ) {
        void synchronizeProjects();
      }
    }

    window.addEventListener(
      "storage",
      handleStorage
    );

    window.addEventListener(
      WORKSPACE_PROJECT_CHANGE_EVENT,
      synchronizeProjects
    );

    window.addEventListener(
      "focus",
      synchronizeProjects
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
        synchronizeProjects
      );

      window.removeEventListener(
        "focus",
        synchronizeProjects
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [synchronizeProjects]);

  // ==========================================
  // ACCESS VALIDATION
  // ==========================================

  const requireProjectAccess = useCallback(() => {
    if (
      !user ||
      !scopeKey ||
      currentScopeRef.current !== scopeKey
    ) {
      throw new Error(
        "Project access is unavailable."
      );
    }
  }, [user, scopeKey]);

  // ==========================================
  // CREATE PROJECT
  // ==========================================

  const createProject = useCallback(
    async (projectData, options = {}) => {
      requireProjectAccess();

      const project =
        await projectService.createProject(
          user,
          workspaceId,
          projectData,
          options
        );

      requireProjectAccess();

      return project;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // ==========================================
  // UPDATE PROJECT
  // ==========================================

  const updateProject = useCallback(
    async (
      projectId,
      projectData,
      options = {}
    ) => {
      requireProjectAccess();

      const project =
        await projectService.updateProject(
          user,
          workspaceId,
          projectId,
          projectData,
          options
        );

      requireProjectAccess();

      return project;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // ==========================================
  // DELETE PROJECT
  // ==========================================

  const deleteProject = useCallback(
    async (projectId, options = {}) => {
      requireProjectAccess();

      const result =
        await projectService.deleteProject(
          user,
          workspaceId,
          projectId,
          options
        );

      requireProjectAccess();

      return result;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // ==========================================
  // READ PROJECT MEMBERS
  // ==========================================

  const getProjectMembers = useCallback(
    async (projectId, options = {}) => {
      requireProjectAccess();

      const result =
        await projectMemberService.getProjectMembers(
          user,
          workspaceId,
          projectId,
          options
        );

      requireProjectAccess();

      return result;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // ==========================================
  // PROJECT MEMBER SNAPSHOT
  // ==========================================

  const getProjectMembersSnapshot = useCallback(
    (projectId) => {
      requireProjectAccess();

      return projectMemberService.getProjectMembersSnapshot(
        user,
        workspaceId,
        projectId
      );
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // ==========================================
  // ASSIGN PROJECT MEMBER
  // ==========================================

  const assignProjectMember = useCallback(
    async (
      projectId,
      targetUserId,
      options = {}
    ) => {
      requireProjectAccess();

      const result =
        await projectMemberService.assignProjectMember(
          user,
          workspaceId,
          projectId,
          targetUserId,
          options
        );

      requireProjectAccess();

      return result;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // ==========================================
  // REMOVE PROJECT MEMBER
  // ==========================================

  const removeProjectMember = useCallback(
    async (
      projectId,
      targetUserId,
      options = {}
    ) => {
      requireProjectAccess();

      const result =
        await projectMemberService.removeProjectMember(
          user,
          workspaceId,
          projectId,
          targetUserId,
          options
        );

      requireProjectAccess();

      return result;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // ==========================================
  // CURRENT PROJECT DATA
  // ==========================================

  const dashboard =
    scopeKey &&
    state.scopeKey === scopeKey
      ? state.dashboard
      : null;

  const projects = useMemo(
    () =>
      dashboard?.projects ??
      EMPTY_PROJECTS,
    [dashboard]
  );

  // ==========================================
  // LOADING AND ERROR STATES
  // ==========================================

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
    scopeKey &&
    state.scopeKey === scopeKey
      ? state.error
      : "";

  // ==========================================
  // PROJECT SELECTOR
  // ==========================================

  const getProjectById = useCallback(
    (projectId) =>
      projects.find(
        (project) =>
          project.id === projectId
      ) ?? null,
    [projects]
  );

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = useMemo(
    () => ({
      workspaceId,

      projects,
      dashboard,
      isLoading,
      error,

      refreshProjects,
      synchronizeProjects,
      getProjectById,

      createProject,
      updateProject,
      deleteProject,

      getProjectMembers,
      getProjectMembersSnapshot,
      assignProjectMember,
      removeProjectMember,
    }),
    [
      workspaceId,

      projects,
      dashboard,
      isLoading,
      error,

      refreshProjects,
      synchronizeProjects,
      getProjectById,

      createProject,
      updateProject,
      deleteProject,

      getProjectMembers,
      getProjectMembersSnapshot,
      assignProjectMember,
      removeProjectMember,
    ]
  );

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
}

// ==========================================
// CUSTOM PROJECT HOOK
// ==========================================

export function useProjects() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error(
      "useProjects must be used within a ProjectProvider."
    );
  }

  return context;
}