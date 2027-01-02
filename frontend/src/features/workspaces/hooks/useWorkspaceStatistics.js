"use client";

import {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
} from "react";

import {
  useAuth,
} from "@/features/auth/context/AuthProvider";

import {
  useWorkspaces,
} from "../context/WorkspaceProvider";

import {
  getWorkspaceStatisticsAsync,
} from "../services/workspaceStatisticsService";

import {
  PROJECT_STORAGE_KEY,
  WORKSPACE_PROJECT_CHANGE_EVENT,
} from "@/features/projects/storage/projectStorage";

import {
  TASK_STORAGE_KEY,
} from "@/features/tasks/storage/taskStorage";

const WORKSPACE_STORAGE_KEY =
  "sthapna_workspace_data";

const INITIAL_STATE = {
  scopeKey: null,
  statistics: null,
  status: "loading",
  error: "",
};

export default function useWorkspaceStatistics(
  workspaceId
) {
  const {
    user,
    isInitializing,
  } = useAuth();

  const {
    getWorkspaceById,
  } = useWorkspaces();

  const result =
    getWorkspaceById(workspaceId);

  const membership =
    result?.membership;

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
    currentScopeRef.current =
      scopeKey && !isInitializing
        ? { key: scopeKey }
        : null;

    return () => {
      currentScopeRef.current = null;

      requestRef.current += 1;
    };
  }, [
    scopeKey,
    isInitializing,
  ]);

  // ==========================================
  // REFRESH STATISTICS
  // ==========================================

  const refreshStatistics = useCallback(
    async () => {
      const scope = currentScopeRef.current;

      if (
        isInitializing ||
        !user ||
        !scopeKey ||
        scope?.key !== scopeKey
      ) {
        return;
      }

      const requestId = ++requestRef.current;

      setState({
        scopeKey,
        statistics: null,
        status: "loading",
        error: "",
      });

      try {
        const statistics =
          await getWorkspaceStatisticsAsync(
            user,
            workspaceId
          );

        // Ignore outdated requests.

        if (
          requestId !== requestRef.current ||
          currentScopeRef.current !== scope
        ) {
          return;
        }

        setState({
          scopeKey,
          statistics,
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

        setState({
          scopeKey,
          statistics: null,
          status: "error",

          error:
            error.message ||
            "Unable to load workspace statistics.",
        });
      }
    },
    [
      user,
      workspaceId,
      scopeKey,
      isInitializing,
    ]
  );

  // ==========================================
  // INITIAL STATISTICS LOADING
  // ==========================================

  useEffect(() => {
    if (!scopeKey || isInitializing) {
      return;
    }

    const timeoutId = setTimeout(() => {
      void refreshStatistics();
    }, 0);

    return () => {
      clearTimeout(timeoutId);

      requestRef.current += 1;
    };
  }, [
    scopeKey,
    isInitializing,
    refreshStatistics,
  ]);

  // ==========================================
  // AUTOMATIC SYNCHRONIZATION
  // ==========================================

  useEffect(() => {
    if (!scopeKey || isInitializing) {
      return;
    }

    function handleStorageChange(event) {
      if (
        event.storageArea !== window.localStorage
      ) {
        return;
      }

      if (
        event.key === PROJECT_STORAGE_KEY ||
        event.key === TASK_STORAGE_KEY ||
        event.key === WORKSPACE_STORAGE_KEY ||
        event.key === null
      ) {
        void refreshStatistics();
      }
    }

    function handleVisibilityChange() {
      if (
        document.visibilityState === "visible"
      ) {
        void refreshStatistics();
      }
    }

    window.addEventListener(
      "storage",
      handleStorageChange
    );

    window.addEventListener(
      WORKSPACE_PROJECT_CHANGE_EVENT,
      refreshStatistics
    );

    window.addEventListener(
      "focus",
      refreshStatistics
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorageChange
      );

      window.removeEventListener(
        WORKSPACE_PROJECT_CHANGE_EVENT,
        refreshStatistics
      );

      window.removeEventListener(
        "focus",
        refreshStatistics
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [
    scopeKey,
    isInitializing,
    refreshStatistics,
  ]);

  // ==========================================
  // CURRENT SCOPE VALIDATION
  // ==========================================

  const isCurrentScope =
    Boolean(scopeKey) &&
    state.scopeKey === scopeKey;

  const statistics =
    isCurrentScope && !isInitializing
      ? state.statistics
      : null;

  const isLoading =
    isInitializing ||
    Boolean(
      scopeKey &&
      (
        !isCurrentScope ||
        state.status === "loading"
      )
    );

  const error =
    isCurrentScope && !isInitializing
      ? state.error
      : "";

  return {
    statistics,
    isLoading,
    error,
    refreshStatistics,
  };
}