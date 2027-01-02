"use client";

import {
  useState,
  useRef,
} from "react";

import { useRouter } from "next/navigation";

import {
  TriangleAlert,
  LogOut,
  Trash2,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import Modal from "@/components/ui/overlay/Modal";

import { useToast } from "@/components/ui/feedback/ToastProvider";

import { useWorkspaces } from "../context/WorkspaceProvider";

import {
  canLeaveWorkspace,
  canDeleteWorkspace,
} from "../utils/workspacePermissions";

export default function WorkspaceDangerZone({
  workspaceId,
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const {
    getWorkspaceById,
    leaveWorkspace,
    deleteWorkspace,
    isLoading,
    error,
  } = useWorkspaces();

  const result = getWorkspaceById(workspaceId);

  const workspace = result?.workspace;
  const membership = result?.membership;

  const [activeAction, setActiveAction] =
    useState(null);

  const [confirmation, setConfirmation] =
    useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState("");

  const submittingRef = useRef(false);

  const canLeave = canLeaveWorkspace(membership);
  const canDelete = canDeleteWorkspace(membership);

  const isDelete = activeAction === "delete";

  const actionsDisabled =
    isLoading || Boolean(error) || isSubmitting;

  function handleOpen(action) {
    if (actionsDisabled || submittingRef.current) {
      return;
    }

    if (action === "leave" && !canLeave) return;
    if (action === "delete" && !canDelete) return;

    setConfirmation("");
    setSubmitError("");
    setActiveAction(action);
  }

  function handleClose() {
    if (submittingRef.current) return;

    setActiveAction(null);
    setConfirmation("");
    setSubmitError("");
  }

  async function handleConfirm(event) {
    event.preventDefault();

    if (
      !workspace ||
      !activeAction ||
      submittingRef.current
    ) {
      return;
    }

    if (isDelete) {
      if (!canDelete) return;

      if (confirmation !== workspace.name) {
        setSubmitError(
          "Please enter the exact workspace name."
        );
        return;
      }
    } else if (!canLeave) {
      return;
    }

    submittingRef.current = true;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      if (isDelete) {
        await deleteWorkspace(workspaceId);
      } else {
        await leaveWorkspace(workspaceId);
      }

      showToast({
        type: "success",
        title: isDelete
          ? "Workspace deleted"
          : "Workspace left",
        description: isDelete
          ? `${workspace.name} has been deleted.`
          : `You have left ${workspace.name}.`,
      });

      setActiveAction(null);

      router.replace("/workspaces");
    } catch (error) {
      setSubmitError(
        error.message ||
          "Unable to complete this action. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (!workspace || !membership) {
    return null;
  }

  return (
    <Card className="border-danger/30 p-5 sm:p-card">

      {/* Section Header */}

      <div className="flex items-center gap-3">
        <TriangleAlert
          size={22}
          className="text-danger"
          aria-hidden="true"
        />

        <h2 className="text-lg font-semibold text-danger">
          Danger Zone
        </h2>
      </div>

      <p className="mt-2 text-sm text-muted">
        Manage actions that affect your workspace
        access or availability.
      </p>

      {/* Leave Workspace */}

      {canLeave && (
        <div
          className="
            mt-6 flex flex-col gap-4
            rounded-lg border border-border p-4
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <div>
            <h3 className="font-medium text-foreground">
              Leave Workspace
            </h3>

            <p className="mt-1 text-sm text-muted">
              Remove your membership and lose access
              to this workspace.
            </p>
          </div>

          <Button
            variant="danger"
            icon={LogOut}
            className="shrink-0"
            onClick={() => handleOpen("leave")}
            disabled={actionsDisabled}
          >
            Leave Workspace
          </Button>
        </div>
      )}

      {/* Delete Workspace */}

      {canDelete && (
        <div
          className="
            mt-6 flex flex-col gap-4
            rounded-lg border border-danger/20 p-4
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <div>
            <h3 className="font-medium text-foreground">
              Delete Workspace
            </h3>

            <p className="mt-1 text-sm text-muted">
              Permanently remove this workspace
              and revoke access for all members.
            </p>
          </div>

          <Button
            variant="danger"
            icon={Trash2}
            className="shrink-0"
            onClick={() => handleOpen("delete")}
            disabled={actionsDisabled}
          >
            Delete Workspace
          </Button>
        </div>
      )}

      {/* Owner Information */}

      {canDelete && (
        <p className="mt-4 text-xs leading-relaxed text-muted">
          Workspace owners cannot leave their own
          workspace. Ownership transfer is not
          currently supported.
        </p>
      )}

      {/* Confirmation Modal */}

      <Modal
        open={Boolean(activeAction)}
        onClose={handleClose}
        title={
          isDelete
            ? "Delete Workspace"
            : "Leave Workspace"
        }
        description="Please review this action carefully."
        size="md"
        dismissalLocked={isSubmitting}
      >
        {activeAction && (
          <form
            onSubmit={handleConfirm}
            className="space-y-5"
          >

            <div className="flex items-start gap-4">
              <div
                className="
                  flex h-12 w-12 shrink-0
                  items-center justify-center
                  rounded-xl bg-danger-soft
                  text-danger
                "
              >
                <TriangleAlert
                  size={24}
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0">
                <p className="break-words font-semibold text-foreground">
                  {isDelete ? "Delete" : "Leave"}{" "}
                  {workspace.name}?
                </p>

                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {isDelete
                    ? "The workspace will be removed and all members will lose access. This action cannot be undone through the application."
                    : "You will lose access to this workspace. You can join again using a valid invitation code."}
                </p>
              </div>
            </div>

            {/* Additional Delete Confirmation */}

            {isDelete && (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  Type the workspace name below
                  to confirm deletion.
                </p>

                <div
                  className="
                    select-all break-words rounded-lg
                    bg-neutral-soft p-3 text-sm
                    font-semibold text-foreground
                  "
                >
                  {workspace.name}
                </div>

                <Input
                  label="Confirm workspace name"
                  name="confirmation"
                  placeholder="Enter workspace name"
                  value={confirmation}
                  onChange={(event) => {
                    setConfirmation(event.target.value);
                    setSubmitError("");
                  }}
                  autoComplete="off"
                  disabled={isSubmitting}
                  required
                />
              </div>
            )}

            {/* Submission Error */}

            {submitError && (
              <div
                role="alert"
                className="
                  rounded-lg border border-danger/20
                  bg-danger-soft p-3
                  text-sm text-danger
                "
              >
                {submitError}
              </div>
            )}

            {/* Modal Actions */}

            <div
              className="
                flex flex-col-reverse gap-3
                border-t border-border pt-5
                sm:flex-row sm:justify-end
              "
            >
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="danger"
                icon={isDelete ? Trash2 : LogOut}
                loading={isSubmitting}
                loadingText={
                  isDelete ? "Deleting..." : "Leaving..."
                }
                disabled={
                  isSubmitting ||
                  (isDelete
                    ? !canDelete ||
                      confirmation !== workspace.name
                    : !canLeave)
                }
              >
                {isDelete
                  ? "Delete Workspace"
                  : "Leave Workspace"}
              </Button>
            </div>

          </form>
        )}
      </Modal>

    </Card>
  );
}
