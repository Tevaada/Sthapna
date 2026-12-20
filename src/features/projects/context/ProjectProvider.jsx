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

import { PROJECT_STORAGE_KEY, WORKSPACE_PROJECT_CHANGE_EVENT } from "../storage/projectStorage";
import { getDashboardData, getDashboardDataAsync } from "@/features/dashboard/services/dashboardService";

const ProjectContext = createContext(null);

const INITIAL_STATE = {
  scopeKey: null,
  dashboard: null,
  status: "loading",
  error: "",
};

export function ProjectProvider({
  workspaceId,
  children,
}) {
  const { user, isInitializing } = useAuth();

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

  // Track the current workspace access scope.

  useLayoutEffect(() => {
    currentScopeRef.current = scopeKey;

    return () => {
      currentScopeRef.current = null;
      requestRef.current += 1;
    };
  }, [scopeKey]);

  // Retrieve projects asynchronously.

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

  // Load projects when workspace access changes.

  useEffect(() => {
    if (!scopeKey) {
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
    refreshProjects,
  ]);

  // Synchronize projects directly from storage.

  const synchronizeProjects = useCallback(() => {
    if (
      !user ||
      !scopeKey ||
      currentScopeRef.current !== scopeKey
    ) {
      return;
    }

    requestRef.current += 1;

    try {
      const dashboard =
        getDashboardData(
          { id: workspaceId },
          user
        );

      setState({
        scopeKey,
        dashboard,
        status: "success",
        error: "",
      });
    } catch (error) {
      setState({
        scopeKey,
        dashboard: null,
        status: "error",

        error:
          error.message ||
          "Unable to synchronize projects.",
      });
    }
  }, [user, workspaceId, scopeKey]);

  // Synchronize changes across browser tabs.

  useEffect(() => {
    function handleStorage(event) {
      if (
        event.storageArea === window.localStorage &&
        (
          event.key === PROJECT_STORAGE_KEY ||
          event.key === "sthapna_workspace_data" ||
          event.key === null
        )
      ) {
        synchronizeProjects();
      }
    }

    window.addEventListener(
      "storage",
      handleStorage
    );
    window.addEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, synchronizeProjects);

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
      window.removeEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, synchronizeProjects);
    };
  }, [synchronizeProjects]);

  // Verify the current project access scope.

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

  // CREATE: Create a new project.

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

      return project;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // UPDATE: Update an existing project.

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

      return project;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // DELETE: Delete an existing project.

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

      return result;
    },
    [
      user,
      workspaceId,
      requireProjectAccess,
    ]
  );

  // READ: Retrieve project members.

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

  // READ: Retrieve the latest project members.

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

  // CREATE: Assign a member to a project.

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

  // DELETE: Remove a member from a project.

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

  // Only expose projects from the current scope.

  const dashboard = scopeKey && state.scopeKey === scopeKey
    ? state.dashboard
    : null;

  const projects = useMemo(() => dashboard?.projects ?? [], [dashboard]);

  // Calculate loading and error states.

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

  // Retrieve an individual project.

  const getProjectById = useCallback(
    (projectId) =>
      projects.find(
        (project) => project.id === projectId
      ) ?? null,
    [projects]
  );

  // Expose project state and operations.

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

// Custom hook for accessing project context.

export function useProjects() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error(
      "useProjects must be used within a ProjectProvider."
    );
  }

  return context;
}
