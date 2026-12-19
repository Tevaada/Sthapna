"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import {
  Folder,
  Search,
  Users,
  UserPlus,
  UserMinus,
  LoaderCircle,
  RefreshCw,
  CircleAlert,
} from "lucide-react";

import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

import Input from "@/components/ui/form/Input";
import { Modal } from "@/components/ui/overlay";

import { useProjects } from "../context/ProjectProvider";

const EMPTY_MEMBERS = {
  assignedMembers: [],
  availableMembers: [],
};

// Generate initials for member avatars.

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase() || "U"
  );
}

// Individual member row.

function MemberRow({
  member,
  isAssigned,
  isProcessing,
  isDisabled,
  onAction,
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
        {getInitials(member.name)}
      </div>

      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-foreground">
          {member.name}
        </p>

        <p className="break-all text-xs text-muted">
          {member.email}
        </p>

        <div className="mt-1">
          <Badge
            variant={
              member.role === "teacher"
                ? "info"
                : "default"
            }
          >
            {member.role === "teacher"
              ? "Teacher"
              : "Student"}
          </Badge>
        </div>
      </div>

      <Button
        size="sm"
        variant={
          isAssigned ? "outline" : "primary"
        }
        icon={
          isAssigned ? UserMinus : UserPlus
        }
        loading={isProcessing}
        loadingText={
          isAssigned
            ? "Removing..."
            : "Assigning..."
        }
        disabled={isDisabled}
        className={
          isAssigned
            ? "text-danger hover:text-danger"
            : ""
        }
        onClick={() => onAction(member)}
      >
        {isAssigned ? "Remove" : "Assign"}
      </Button>
    </div>
  );
}

// Project member management content.

function ProjectMembersContent({
  project,
  onClose,
  onProcessingChange,
}) {
  const {
    projects,
    getProjectMembers,
    getProjectMembersSnapshot,
    assignProjectMember,
    removeProjectMember,
  } = useProjects();

  const [members, setMembers] =
    useState(EMPTY_MEMBERS);

  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState("");

  const [actionError, setActionError] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  const [processingMemberId, setProcessingMemberId] =
    useState(null);

  const requestRef = useRef(0);
  const processingRef = useRef(false);
  const mountedRef = useRef(false);

  const projectId = project.id;

  // Track the component lifecycle.

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, []);

  // Load assigned and available members.

  const loadMembers = useCallback(async () => {
    const requestId = ++requestRef.current;

    setIsLoading(true);
    setLoadError("");

    try {
      const result = await getProjectMembers(
        projectId
      );

      if (
        !mountedRef.current ||
        requestId !== requestRef.current
      ) {
        return;
      }

      setMembers(result);
    } catch (error) {
      if (
        !mountedRef.current ||
        requestId !== requestRef.current
      ) {
        return;
      }

      setMembers(EMPTY_MEMBERS);

      setLoadError(
        error.message ||
          "Unable to load project members."
      );
    } finally {
      if (
        mountedRef.current &&
        requestId === requestRef.current
      ) {
        setIsLoading(false);
      }
    }
  }, [projectId, getProjectMembers]);

  // Load members when the modal opens.

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadMembers();
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      requestRef.current += 1;
    };
  }, [loadMembers]);

  // Synchronize member changes from storage.

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (processingRef.current) {
        return;
      }

      try {
        const result =
          getProjectMembersSnapshot(projectId);

        requestRef.current += 1;

        setMembers(result);
        setLoadError("");
        setIsLoading(false);
      } catch (error) {
        requestRef.current += 1;

        setMembers(EMPTY_MEMBERS);

        setLoadError(
          error.message ||
            "Unable to synchronize project members."
        );

        setIsLoading(false);
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [
    projects,
    projectId,
    getProjectMembersSnapshot,
  ]);

  // Handle assignment and removal.

  async function handleMemberAction(
    member,
    action
  ) {
    if (
      processingRef.current ||
      isLoading ||
      loadError
    ) {
      return;
    }

    processingRef.current = true;

    requestRef.current += 1;

    setProcessingMemberId(member.id);
    setActionError("");
    setSuccessMessage("");

    onProcessingChange(true);

    try {
      if (action === "assign") {
        await assignProjectMember(
          projectId,
          member.id
        );
      } else {
        await removeProjectMember(
          projectId,
          member.id
        );
      }

      if (!mountedRef.current) {
        return;
      }

      const latestMembers =
        getProjectMembersSnapshot(projectId);

      setMembers(latestMembers);

      setSuccessMessage(
        action === "assign"
          ? `${member.name} was assigned successfully.`
          : `${member.name} was removed successfully.`
      );
    } catch (error) {
      if (!mountedRef.current) {
        return;
      }

      setActionError(
        error.message ||
          "Unable to update project members."
      );

      // Retrieve the latest confirmed state.

      try {
        setMembers(
          getProjectMembersSnapshot(projectId)
        );
      } catch {
        setMembers(EMPTY_MEMBERS);

        setLoadError(
          "Unable to refresh project members."
        );
      }
    } finally {
      processingRef.current = false;

      if (mountedRef.current) {
        setProcessingMemberId(null);
        onProcessingChange(false);
      }
    }
  }

  // Filter members by name or email.

  const searchTerm = search
    .trim()
    .toLowerCase();

  function matchesSearch(member) {
    return (
      member.name
        .toLowerCase()
        .includes(searchTerm) ||
      (member.email ?? "")
        .toLowerCase()
        .includes(searchTerm)
    );
  }

  const assignedMembers =
    members.assignedMembers.filter(
      matchesSearch
    );

  const availableMembers =
    members.availableMembers.filter(
      matchesSearch
    );

  const isProcessing =
    processingMemberId !== null;

  return (
    <div className="space-y-5">
      {/* Project information */}

      <div className="flex items-start gap-3 rounded-lg border border-border bg-background p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Folder
            size={22}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0">
          <h3 className="break-words font-semibold text-foreground">
            {project.name}
          </h3>

          <p className="mt-1 break-words text-sm text-muted">
            {project.description ||
              "No description provided."}
          </p>
        </div>
      </div>

      {/* Search */}

      <Input
        label="Search members"
        icon={Search}
        placeholder="Search by name or email..."
        value={search}
        onChange={(event) =>
          setSearch(event.target.value)
        }
        disabled={isLoading || Boolean(loadError)}
      />

      {/* Loading state */}

      {isLoading && (
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-3 py-10"
        >
          <LoaderCircle
            size={28}
            className="animate-spin text-primary"
          />

          <p className="text-sm text-muted">
            Loading project members...
          </p>
        </div>
      )}

      {/* Loading error */}

      {!isLoading && loadError && (
        <div
          role="alert"
          className="space-y-3 rounded-lg border border-danger/20 bg-danger-soft p-4"
        >
          <div className="flex items-start gap-2 text-sm text-danger">
            <CircleAlert
              size={18}
              className="shrink-0"
            />

            <p>{loadError}</p>
          </div>

          <Button
            size="sm"
            variant="outline"
            icon={RefreshCw}
            onClick={loadMembers}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Action feedback */}

      {actionError && (
        <div
          role="alert"
          className="rounded-md bg-danger-soft p-3 text-sm text-danger"
        >
          {actionError}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-md bg-success-soft p-3 text-sm text-success"
        >
          {successMessage}
        </div>
      )}

      {!isLoading && !loadError && (
        <>
          {/* Assigned members */}

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-foreground">
                Assigned Members
              </h3>

              <span className="text-xs text-muted">
                {members.assignedMembers.length}{" "}
                {members.assignedMembers.length === 1
                  ? "member"
                  : "members"}
              </span>
            </div>

            {assignedMembers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-5 text-center">
                <Users
                  size={24}
                  className="text-muted"
                />

                <p className="text-sm text-muted">
                  {searchTerm
                    ? "No matching assigned members."
                    : "No members assigned yet."}
                </p>
              </div>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {assignedMembers.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    isAssigned
                    isProcessing={
                      processingMemberId === member.id
                    }
                    isDisabled={isProcessing}
                    onAction={(selectedMember) =>
                      handleMemberAction(
                        selectedMember,
                        "remove"
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <div className="border-t border-border" />

          {/* Available members */}

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-foreground">
                Available Members
              </h3>

              <span className="text-xs text-muted">
                {members.availableMembers.length}{" "}
                {members.availableMembers.length === 1
                  ? "member"
                  : "members"}
              </span>
            </div>

            {availableMembers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-5 text-center">
                <Users
                  size={24}
                  className="text-muted"
                />

                <p className="text-sm text-muted">
                  {searchTerm
                    ? "No matching available members."
                    : "No available workspace members."}
                </p>
              </div>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {availableMembers.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    isAssigned={false}
                    isProcessing={
                      processingMemberId === member.id
                    }
                    isDisabled={isProcessing}
                    onAction={(selectedMember) =>
                      handleMemberAction(
                        selectedMember,
                        "assign"
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Footer */}

      <div className="flex justify-end border-t border-border pt-4">
        <Button
          variant="secondary"
          disabled={isProcessing}
          onClick={onClose}
        >
          Done
        </Button>
      </div>
    </div>
  );
}

// Main project members modal.

export default function ProjectMembersModal({
  open = false,
  project,
  onClose,
}) {
  const [isProcessing, setIsProcessing] =
    useState(false);

  function handleClose() {
    if (!isProcessing) {
      onClose?.();
    }
  }

  return (
    <Modal
      open={open && Boolean(project)}
      onClose={handleClose}
      title="Manage Project Members"
      description="Assign or remove members from this project."
      size="lg"
      dismissalLocked={isProcessing}
    >
      {open && project && (
        <ProjectMembersContent
          key={project.id}
          project={project}
          onClose={handleClose}
          onProcessingChange={setIsProcessing}
        />
      )}
    </Modal>
  );
}
