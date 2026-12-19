"use client";

import {
  useState,
  useRef,
  useCallback,
} from "react";

import {
  Search,
  Plus,
  LogIn,
  LoaderCircle,
  CircleAlert,
  RefreshCw,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/overlay/Modal";

import { useAuth } from "@/features/auth/context/AuthProvider";

import { useToast } from "@/components/ui/feedback/ToastProvider";

import { useWorkspaces } from "../context/WorkspaceProvider";

import { canCreateWorkspace } from "../utils/workspacePermissions";

import WorkspaceList from "./WorkspaceList";
import WorkspaceForm from "./WorkspaceForm";
import JoinWorkspaceForm from "./JoinWorkspaceForm";

export default function WorkspaceManager() {
  const { user } = useAuth();

  const { showToast } = useToast();

  const {
    workspaces,
    isLoading,
    error,
    refreshWorkspaces,
    createWorkspace,
    joinWorkspace,
  } = useWorkspaces();

  const [searchQuery, setSearchQuery] = useState("");

  const [activeModal, setActiveModal] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const actionsDisabled =
    isLoading || Boolean(error) || isSubmitting;

  // Search workspaces.

  const normalizedQuery =
    searchQuery.trim().toLowerCase();

  const filteredWorkspaces = workspaces.filter(
    ({ workspace }) =>
      workspace.name
        .toLowerCase()
        .includes(normalizedQuery) ||
      (workspace.description ?? "")
        .toLowerCase()
        .includes(normalizedQuery)
  );

  // Open Create Workspace modal.

  function handleOpenCreateModal() {
    if (
      !canCreateWorkspace(user) ||
      actionsDisabled ||
      submittingRef.current
    ) {
      return;
    }

    setActiveModal("create");
  }

  // Open Join Workspace modal.

  function handleOpenJoinModal() {
    if (
      !user ||
      actionsDisabled ||
      submittingRef.current
    ) {
      return;
    }

    setActiveModal("join");
  }

  // Track submission status.

  const handleSubmittingChange = useCallback(
    (submitting) => {
      submittingRef.current = submitting;

      setIsSubmitting(submitting);
    },
    []
  );

  // Close modal safely.

  const handleCloseModal = useCallback(() => {
    if (submittingRef.current) return;

    setActiveModal(null);
  }, []);

  // Create workspace.

  async function handleCreateWorkspace(workspaceData) {
    const result = await createWorkspace(
      workspaceData
    );

    setActiveModal(null);
    setSearchQuery("");

    showToast({
      type: "success",
      title: "Workspace created",
      description:
        `${result.workspace.name} has been created successfully.`,
    });
  }

  // Join workspace.

  async function handleJoinWorkspace(inviteCode) {
    const result = await joinWorkspace(inviteCode);

    setActiveModal(null);
    setSearchQuery("");

    showToast({
      type: "success",
      title: "Workspace joined",
      description:
        `You have successfully joined ${result.workspace.name}.`,
    });
  }

  return (
    <div>
      <PageHeader
        title="My Workspaces"
        description="Manage your teams and collaborate on projects."
      />

      {/* Search and Actions */}

      <div
        className="
          mb-8 flex flex-col gap-4
          lg:flex-row lg:items-center
          lg:justify-between
        "
      >
        <div className="w-full lg:max-w-sm">
          <Input
            name="workspaceSearch"
            type="search"
            icon={Search}
            placeholder="Search workspaces..."
            aria-label="Search workspaces"
            value={searchQuery}
            disabled={isLoading}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <Button
            variant="outline"
            icon={LogIn}
            onClick={handleOpenJoinModal}
            disabled={actionsDisabled}
          >
            Join Workspace
          </Button>

          {canCreateWorkspace(user) && (
            <Button
              icon={Plus}
              onClick={handleOpenCreateModal}
              disabled={actionsDisabled}
            >
              Create Workspace
            </Button>
          )}

        </div>
      </div>

      {/* Loading State */}

      {isLoading && workspaces.length === 0 ? (
        <div
          role="status"
          className="
            flex min-h-72 flex-col
            items-center justify-center gap-4
            rounded-xl border border-border
            bg-surface
          "
        >
          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
            aria-hidden="true"
          />

          <p className="text-sm text-muted">
            Loading your workspaces...
          </p>
        </div>
      ) : error && workspaces.length === 0 ? (

        /* Error State */

        <div
          role="alert"
          className="
            flex min-h-72 flex-col
            items-center justify-center
            rounded-xl border border-border
            bg-surface px-6 py-12 text-center
          "
        >
          <div
            className="
              flex h-14 w-14 items-center
              justify-center rounded-xl
              bg-danger-soft text-danger
            "
          >
            <CircleAlert
              size={28}
              aria-hidden="true"
            />
          </div>

          <h2 className="mt-5 text-lg font-semibold text-foreground">
            Unable to load workspaces
          </h2>

          <p className="mt-2 max-w-sm text-sm text-muted">
            {error}
          </p>

          <Button
            variant="outline"
            icon={RefreshCw}
            className="mt-5"
            onClick={refreshWorkspaces}
          >
            Try Again
          </Button>
        </div>
      ) : (

        /* Workspace Results */

        <>
          {error && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/20 bg-warning-soft p-4 text-sm text-warning"
            >
              <div>
                <p className="font-semibold">Unable to refresh workspaces</p>
                <p className="mt-1">{error}</p>
              </div>
              <Button variant="outline" size="sm" icon={RefreshCw} onClick={refreshWorkspaces}>
                Try Again
              </Button>
            </div>
          )}
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-muted">
              YOUR WORKSPACES
            </h2>

            <p
              aria-live="polite"
              className="text-sm text-muted"
            >
              {filteredWorkspaces.length}{" "}
              {filteredWorkspaces.length === 1
                ? "Workspace"
                : "Workspaces"}
            </p>
          </div>

          <WorkspaceList
            workspaces={filteredWorkspaces}
            searchQuery={searchQuery}
          />
        </>
      )}

      {/* Create Workspace Modal */}

      <Modal
        open={activeModal === "create"}
        onClose={handleCloseModal}
        title="Create Workspace"
        description="Create a space for your team to collaborate."
        size="lg"
        dismissalLocked={isSubmitting}
      >
        {activeModal === "create" && (
          <WorkspaceForm
            onSubmit={handleCreateWorkspace}
            onCancel={handleCloseModal}
            onSubmittingChange={handleSubmittingChange}
          />
        )}
      </Modal>

      {/* Join Workspace Modal */}

      <Modal
        open={activeModal === "join"}
        onClose={handleCloseModal}
        title="Join Workspace"
        description="Enter an invitation code to join your team."
        size="md"
        dismissalLocked={isSubmitting}
      >
        {activeModal === "join" && (
          <JoinWorkspaceForm
            onSubmit={handleJoinWorkspace}
            onCancel={handleCloseModal}
            onSubmittingChange={handleSubmittingChange}
          />
        )}
      </Modal>
    </div>
  );
}
