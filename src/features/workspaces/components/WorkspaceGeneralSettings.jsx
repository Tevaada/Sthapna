"use client";

import {
  useState,
  useRef,
  useCallback,
} from "react";

import {
  Layers,
  Pencil,
  Users,
  CalendarDays,
  Clock,
  ShieldCheck,
  Info,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/overlay/Modal";

import { useToast } from "@/components/ui/feedback/ToastProvider";

import { useWorkspaces } from "../context/WorkspaceProvider";

import {
  canEditWorkspace,
} from "../utils/workspacePermissions";

import EditWorkspaceForm from "./EditWorkspaceForm";
import WorkspaceDangerZone from "./WorkspaceDangerZone";

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function InformationItem({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="flex items-start gap-3">

      <div
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-lg bg-neutral-soft text-muted
        "
      >
        <Icon size={19} aria-hidden="true" />
      </div>

      <div className="min-w-0">
        <p className="text-sm text-muted">
          {label}
        </p>

        <p className="mt-1 break-words font-medium text-foreground">
          {value}
        </p>
      </div>

    </div>
  );
}

export default function WorkspaceGeneralSettings({
  workspaceId,
}) {
  const { showToast } = useToast();

  const {
    getWorkspaceById,
    updateWorkspace,
    isLoading,
    error,
  } = useWorkspaces();

  const result = getWorkspaceById(workspaceId);

  const workspace = result?.workspace;
  const membership = result?.membership;

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const canEdit = canEditWorkspace(membership);

  const handleSubmittingChange = useCallback((value) => {
    submittingRef.current = value;
    setIsSubmitting(value);
  }, []);

  function handleOpenEdit() {
    if (
      !canEdit ||
      submittingRef.current ||
      isLoading ||
      error
    ) {
      return;
    }

    setIsEditOpen(true);
  }

  const handleCloseEdit = useCallback(() => {
    if (submittingRef.current) return;

    setIsEditOpen(false);
  }, []);

  async function handleUpdateWorkspace(formData) {
    if (!canEdit) {
      throw new Error(
        "Only the workspace owner can edit this workspace."
      );
    }

    await updateWorkspace(workspaceId, formData);

    setIsEditOpen(false);

    showToast({
      type: "success",
      title: "Workspace updated",
      description:
        "Your workspace information has been updated successfully.",
    });
  }

  if (!workspace || !membership) {
    return null;
  }

  return (
    <div className="space-y-6">

      {/* Workspace Information */}

      <Card className="p-5 sm:p-card">

        <div
          className="
            flex flex-col gap-4
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Workspace Information
            </h2>

            <p className="mt-2 text-sm text-muted">
              View and manage your workspace details.
            </p>
          </div>

          {canEdit && (
            <Button
              variant="outline"
              icon={Pencil}
              onClick={handleOpenEdit}
              disabled={
                isSubmitting ||
                isLoading ||
                Boolean(error)
              }
            >
              Edit Workspace
            </Button>
          )}
        </div>

        {/* Workspace Identity */}

        <div
          className="
            mt-6 flex items-start gap-4
            rounded-lg border border-border
            bg-background p-4 sm:p-5
          "
        >
          <div
            className="
              flex h-14 w-14 shrink-0
              items-center justify-center
              rounded-xl bg-primary-soft
              text-primary
            "
          >
            <Layers size={28} aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="break-words text-lg font-semibold text-foreground">
              {workspace.name}
            </h3>

            <p className="mt-2 break-words text-sm leading-relaxed text-muted">
              {workspace.description ||
                "No description provided."}
            </p>
          </div>
        </div>

        {/* Workspace Metadata */}

        <div
          className="
            mt-6 grid grid-cols-1 gap-6
            sm:grid-cols-2
          "
        >
          <InformationItem
            icon={Users}
            label="Total Members"
            value={workspace.members ?? 0}
          />

          <InformationItem
            icon={ShieldCheck}
            label="Your Workspace Role"
            value={
              membership.role === "owner"
                ? "Owner"
                : "Member"
            }
          />

          <InformationItem
            icon={CalendarDays}
            label="Created Date"
            value={formatDate(workspace.createdAt)}
          />

          <InformationItem
            icon={Clock}
            label="Last Updated"
            value={formatDate(workspace.updatedAt)}
          />
        </div>

      </Card>

      {/* Workspace Permissions */}

      <Card className="p-5 sm:p-card">

        <div className="flex items-center gap-3">
          <ShieldCheck
            size={22}
            className="text-primary"
            aria-hidden="true"
          />

          <h2 className="text-lg font-semibold text-foreground">
            Workspace Permissions
          </h2>
        </div>

        <p className="mt-2 text-sm text-muted">
          Your permissions are determined by your
          role in this workspace.
        </p>

        <div
          className="
            mt-5 flex flex-col gap-3
            rounded-lg border border-border p-4
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <div>
            <p className="font-medium text-foreground">
              Current Role
            </p>

            <p className="mt-1 text-sm text-muted">
              {canEdit
                ? "You can manage workspace information and members."
                : "You can view workspace information and collaborate."}
            </p>
          </div>

          <div className="shrink-0">
            <Badge
              variant={canEdit ? "primary" : "outline"}
            >
              {canEdit ? "Owner" : "Member"}
            </Badge>
          </div>
        </div>

        {!canEdit && (
          <div
            className="
              mt-4 flex items-start gap-3
              rounded-lg bg-info-soft p-4
              text-sm text-info
            "
          >
            <Info
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />

            <p>
              Only the workspace owner can modify
              workspace information.
            </p>
          </div>
        )}

      </Card>
        {/* Workspace Danger Zone */}

      <WorkspaceDangerZone workspaceId={workspaceId} />
        {/* Edit Workspace Modal */}

      <Modal
        open={isEditOpen && canEdit}
        onClose={handleCloseEdit}
        title="Edit Workspace"
        description="Update your workspace name and description."
        size="md"
        dismissalLocked={isSubmitting}
      >
        {isEditOpen && canEdit && (
          <EditWorkspaceForm
            workspace={workspace}
            onSubmit={handleUpdateWorkspace}
            onCancel={handleCloseEdit}
            onSubmittingChange={handleSubmittingChange}
          />
        )}
      </Modal>

    </div>
  );
}
