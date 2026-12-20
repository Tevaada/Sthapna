"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  useAuth,
} from "@/features/auth/context/AuthProvider";

import {
  useWorkspaces,
} from "../context/WorkspaceProvider";

import {
  getWorkspaceStatistics,
} from "../services/workspaceStatisticsService";

import {
  PROJECT_STORAGE_KEY,
  WORKSPACE_PROJECT_CHANGE_EVENT,
} from "@/features/projects/storage/projectStorage";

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

  // Retrieve the latest statistics.

  const refreshStatistics = useCallback(() => {
    if (
      isInitializing ||
      !user ||
      !scopeKey
    ) {
      return;
    }

    try {
      const statistics =
        getWorkspaceStatistics(
          user,
          workspaceId
        );

      setState({
        scopeKey,
        statistics,
        status: "success",
        error: "",
      });
    } catch (error) {
      setState({
        scopeKey,
        statistics: null,
        status: "error",

        error:
          error.message ||
          "Unable to load workspace statistics.",
      });
    }
  }, [
    user,
    workspaceId,
    scopeKey,
    isInitializing,
  ]);

  // Load statistics when the card mounts
  // or workspace information changes.

  useEffect(() => {
    if (!scopeKey || isInitializing) {
      return;
    }

    const timeoutId = setTimeout(() => {
      refreshStatistics();
    }, 0);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [
    scopeKey,
    isInitializing,
    refreshStatistics,
  ]);

  // Synchronize project and workspace changes
  // across browser tabs.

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
        event.key === WORKSPACE_STORAGE_KEY ||
        event.key === null
      ) {
        refreshStatistics();
      }
    }

    // Refresh when returning to the browser tab.

    function handleVisibilityChange() {
      if (
        document.visibilityState === "visible"
      ) {
        refreshStatistics();
      }
    }

    window.addEventListener(
      "storage",
      handleStorageChange
    );

    window.addEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, refreshStatistics);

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

      window.removeEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, refreshStatistics);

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

  // Prevent previous account statistics
  // from being displayed.

  const isCurrentScope =
    Boolean(scopeKey) &&
    state.scopeKey === scopeKey;

  const statistics = isCurrentScope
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

  const error = isCurrentScope
    ? state.error
    : "";

  return {
    statistics,
    isLoading,
    error,
    refreshStatistics,
  };
}
