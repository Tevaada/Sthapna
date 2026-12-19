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

import * as workspaceService from "../services/workspaceService";

const WorkspaceContext = createContext(null);

const INITIAL_STATE = {
  userId: null,
  workspaces: [],
  status: "loading",
  error: "",
};

export default function WorkspaceProvider({ children }) {
  const { user, isInitializing } = useAuth();

  const [state, setState] = useState(INITIAL_STATE);
  const [storageRevision, setStorageRevision] = useState(0);

  const requestRef = useRef(0);
  const currentUserRef = useRef(null);

  const userId = user?.id ?? null;

  useLayoutEffect(() => {
    currentUserRef.current = user;
    return () => {
      currentUserRef.current = null;
      requestRef.current += 1;
    };
  }, [user]);

  // Load workspaces for the authenticated user.

  const refreshWorkspaces = useCallback(async () => {
    if (!user || currentUserRef.current !== user) return;

    const requestId = ++requestRef.current;

    setState((previous) => ({
      userId: user.id,
      workspaces:
        previous.userId === user.id
          ? previous.workspaces
          : [],
      status: "loading",
      error: "",
    }));

    try {
      const result =
        await workspaceService.getUserWorkspaces(user);

      if (requestId !== requestRef.current) return;

      setState({
        userId: user.id,
        workspaces: result,
        status: "success",
        error: "",
      });
    } catch (error) {
      if (requestId !== requestRef.current) return;

      setState((previous) => ({
        ...previous,
        status: "error",
        error:
          error.message ||
          "Unable to load your workspaces.",
      }));
    }
  }, [user]);

  // Reload when the authenticated user changes.

  useEffect(() => {
    if (isInitializing || !user) return;

    const timeout = setTimeout(() => {
      void refreshWorkspaces();
    }, 0);

    return () => {
      clearTimeout(timeout);
      requestRef.current += 1;
    };
  }, [user, isInitializing, refreshWorkspaces]);

// Synchronize workspace changes across browser tabs.

    useEffect(() => {
    if (isInitializing || !user) return;

    function handleStorageChange(event) {
        if (currentUserRef.current !== user || event.storageArea !== window.localStorage) {
        return;
        }

        if (
        event.key === "sthapna_workspace_data" ||
        event.key === null
        ) {
          // Revalidate cached permissions immediately against the latest storage.
          // If storage is unreadable, previous access cannot be confirmed.
          let confirmedWorkspaces = [];
          try {
            confirmedWorkspaces = workspaceService.getUserWorkspacesSnapshot(user);
          } catch {
            // The delayed refresh reports the storage error and offers retry.
          }
          setState({
            userId: user.id,
            workspaces: confirmedWorkspaces,
            status: "loading",
            error: "",
          });
          setStorageRevision((revision) => revision + 1);
          void refreshWorkspaces();
        }
    }

    window.addEventListener(
        "storage",
        handleStorageChange
    );

    return () => {
        window.removeEventListener(
        "storage",
        handleStorageChange
        );
    };
    }, [user, isInitializing, refreshWorkspaces]);


  // Prevent another user's data from being displayed.

  const isCurrentUser = state.userId === userId;

  const workspaces = useMemo(
    () =>
      userId && isCurrentUser
        ? state.workspaces
        : [],
    [userId, isCurrentUser, state.workspaces]
  );

  const isLoading =
    isInitializing ||
    Boolean(
      userId &&
      (!isCurrentUser || state.status === "loading")
    );

  const error =
    userId && isCurrentUser
      ? state.error
      : "";

  // Create workspace.

    const createWorkspace = useCallback(
    async (workspaceData) => {
        const result =
        await workspaceService.createWorkspace(
            workspaceData,
            user
        );

        setState((previous) => {
        if (previous.userId !== user?.id) {
            return previous;
        }

        return {
            ...previous,
            workspaces: [
            ...previous.workspaces.filter(
                (item) =>
                item.workspace.id !== result.workspace.id
            ),
            result,
            ],
        };
        });

        await refreshWorkspaces();

        return result;
    },
    [user, refreshWorkspaces]
    );

  // Join workspace.

    const joinWorkspace = useCallback(
    async (inviteCode) => {
        const result =
        await workspaceService.joinWorkspace(
            inviteCode,
            user
        );

        setState((previous) => {
        if (previous.userId !== user?.id) {
            return previous;
        }

        return {
            ...previous,
            workspaces: [
            ...previous.workspaces.filter(
                (item) =>
                item.workspace.id !== result.workspace.id
            ),
            result,
            ],
        };
        });

        await refreshWorkspaces();

        return result;
    },
    [user, refreshWorkspaces]
    );

  // Update workspace.

  const updateWorkspace = useCallback(
  async (workspaceId, workspaceData) => {
    const result =
      await workspaceService.updateWorkspace(
        workspaceId,
        workspaceData,
        user
      );

    // Update cached workspace information immediately.

    setState((previous) => {
      if (previous.userId !== user?.id) {
        return previous;
      }

      return {
        ...previous,
        workspaces: previous.workspaces.map((item) =>
          item.workspace.id === workspaceId
            ? {
                ...item,
                workspace: {
                  ...item.workspace,
                  ...result.workspace,
                },
              }
            : item
        ),
      };
    });

    // Synchronize with the latest stored data.

    await refreshWorkspaces();

    return result;
  },
  [user, refreshWorkspaces]
  );

  // Leave workspace.

  const leaveWorkspace = useCallback(
  async (workspaceId) => {
    const result =
      await workspaceService.leaveWorkspace(
        workspaceId,
        user
      );

    setState((previous) => {
      if (previous.userId !== user?.id) {
        return previous;
      }

      return {
        ...previous,
        workspaces: previous.workspaces.filter(
          (item) => item.workspace.id !== workspaceId
        ),
      };
    });

    await refreshWorkspaces();

    return result;
  },
  [user, refreshWorkspaces]
  );

  // Delete workspace.

  const deleteWorkspace = useCallback(
  async (workspaceId) => {
    const result =
      await workspaceService.deleteWorkspace(
        workspaceId,
        user
      );

    setState((previous) => {
      if (previous.userId !== user?.id) {
        return previous;
      }

      return {
        ...previous,
        workspaces: previous.workspaces.filter(
          (item) => item.workspace.id !== workspaceId
        ),
      };
    });

    await refreshWorkspaces();

    return result;
  },
  [user, refreshWorkspaces]
  );

  // Retrieve workspace members.

const getWorkspaceMembers = useCallback(
  async (workspaceId) => {
    return workspaceService.getWorkspaceMembers(
      workspaceId,
      user
    );
  },
  [user]
);

// Remove a workspace member.

  const removeWorkspaceMember = useCallback(
    async (workspaceId, membershipId) => {
      const result =
        await workspaceService.removeWorkspaceMember(
          workspaceId,
          membershipId,
          user
        );

      // Keep the confirmed member count even if the following refresh fails.
      setState((previous) =>
        previous.userId === user.id
          ? {
              ...previous,
              workspaces: previous.workspaces.map((entry) =>
                entry.workspace.id === workspaceId
                  ? {
                      ...entry,
                      workspace: {
                        ...entry.workspace,
                        members: result.memberCount,
                      },
                    }
                  : entry
              ),
            }
          : previous
      );

      await refreshWorkspaces();

      return result;
    },
    [user, refreshWorkspaces]
  );
  // Find a workspace in the current user's list.

  const getWorkspaceById = useCallback(
    (workspaceId) =>
      workspaces.find(
        ({ workspace }) =>
          workspace.id === workspaceId
      ),
    [workspaces]
  );
  const value = useMemo(
  () => ({
    workspaces,
    isLoading,
    error,
    storageRevision,

    refreshWorkspaces,

    createWorkspace,
    joinWorkspace,
    updateWorkspace,
    leaveWorkspace,
    deleteWorkspace,

    getWorkspaceById,
    getWorkspaceMembers,
    removeWorkspaceMember,
  }),
  [
    workspaces,
    isLoading,
    error,
    storageRevision,

    refreshWorkspaces,

    createWorkspace,
    joinWorkspace,
    updateWorkspace,
    leaveWorkspace,
    deleteWorkspace,

    getWorkspaceById,
    getWorkspaceMembers,
    removeWorkspaceMember,
  ]
  );
  

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspaces() {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error(
      "useWorkspaces must be used within a WorkspaceProvider."
    );
  }

  return context;
}
