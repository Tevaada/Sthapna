
"use client";

import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useId,
} from "react";

import {
  Folder,
  Users,
  UserPlus,
  UserMinus,
  Search,
  SearchX,
  LoaderCircle,
  CircleAlert,
  RefreshCw,
} from "lucide-react";

import Button from "@/components/ui/Button";

import { Modal } from "@/components/ui/overlay";

import {
  useTasks,
} from "../context/TaskProvider";

import {
  taskMutationError,
} from "../utils/taskMutationError";

// ==========================================
// MEMBER INITIALS
// ==========================================

function getInitials(name) {
  if (typeof name !== "string") {
    return "?";
  }

  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(
        (word) =>
          Array.from(word)[0]?.toUpperCase()
      )
      .join("") || "?"
  );
}

// ==========================================
// MEMBER AVATAR
// ==========================================

function MemberAvatar({ member }) {
  return (
    <div
      className="
        flex size-10 shrink-0 items-center
        justify-center rounded-full
        bg-primary-soft text-sm
        font-semibold text-primary
      "
      aria-hidden="true"
    >
      {getInitials(member.name)}
    </div>
  );
}

// ==========================================
// MEMBER ROW
// ==========================================

function MemberRow({
  member,
  assigned = false,
  disabled = false,
  processing = false,
  onAssign,
  onRemove,
}) {
  return (
    <li
      className="
        flex min-w-0 flex-wrap items-center
        gap-3 rounded-lg border
        border-border p-3
      "
    >
      <MemberAvatar member={member} />

      <div className="min-w-0 flex-1">
        <p
          className="
            wrap-break-word text-sm
            font-medium text-foreground
          "
        >
          {member.name}
        </p>

        {member.email && (
          <p
            className="
              wrap-break-word text-xs
              text-muted
            "
          >
            {member.email}
          </p>
        )}

        <p className="mt-1 text-xs capitalize text-muted">
          {member.role || "Project member"}
        </p>
      </div>

      {assigned ? (
        <Button
          variant="outline"
          size="sm"
          icon={UserMinus}
          className="text-danger"
          loading={processing}
          loadingText="Removing..."
          disabled={disabled || !onRemove}
          onClick={() => onRemove?.(member)}
          aria-label={`Remove ${member.name}`}
        >
          Remove
        </Button>
      ) : (
        <Button
          size="sm"
          icon={UserPlus}
          loading={processing}
          loadingText="Assigning..."
          disabled={disabled || !onAssign}
          onClick={() => onAssign?.(member)}
          aria-label={`Assign ${member.name}`}
        >
          Assign
        </Button>
      )}
    </li>
  );
}

// ==========================================
// EMPTY MEMBER STATE
// ==========================================

function MemberEmptyState({
  icon: Icon = Users,
  title,
  description,
}) {
  return (
    <div
      className="
        flex flex-col items-center
        justify-center gap-2 rounded-lg
        border border-dashed border-border
        px-4 py-6 text-center
      "
    >
      <Icon
        size={26}
        className="text-muted"
        aria-hidden="true"
      />

      <p className="text-sm font-medium text-foreground">
        {title}
      </p>

      <p className="text-xs text-muted">
        {description}
      </p>
    </div>
  );
}

// ==========================================
// MEMBER SECTION
// ==========================================

function MemberSection({
  title,
  members,
  totalCount = members.length,
  assigned = false,
  disabled = false,
  processingMemberId = null,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  onAssign,
  onRemove,
}) {
  return (
    <section className="min-w-0 space-y-3">
      <div
        className="
          flex flex-wrap items-center
          justify-between gap-2
        "
      >
        <h3 className="text-sm font-semibold text-foreground">
          {title}
        </h3>

        <span className="text-xs text-muted">
          {members.length !== totalCount
            ? `${members.length} of ${totalCount}`
            : totalCount}{" "}
          {totalCount === 1
            ? "member"
            : "members"}
        </span>
      </div>

      {members.length === 0 ? (
        <MemberEmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <ul className="min-w-0 space-y-2">
          {members.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              assigned={assigned}
              disabled={disabled}
              processing={
                processingMemberId === member.id
              }
              onAssign={onAssign}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

// ==========================================
// LOADING STATE
// ==========================================

function MemberLoadingState({ message }) {
  return (
    <div
      role="status"
      className="
        flex flex-col items-center
        justify-center gap-3 py-10
      "
    >
      <LoaderCircle
        size={28}
        className="animate-spin text-primary"
        aria-hidden="true"
      />

      <p className="text-sm text-muted">
        {message}
      </p>
    </div>
  );
}

// ==========================================
// ERROR MESSAGE
// ==========================================

function MemberErrorMessage({ message }) {
  return (
    <div
      role="alert"
      className="
        flex items-start gap-3
        rounded-lg border border-danger/20
        bg-danger-soft p-3
      "
    >
      <CircleAlert
        size={18}
        className="mt-0.5 shrink-0 text-danger"
        aria-hidden="true"
      />

      <p
        className="
          min-w-0 wrap-break-word
          text-sm text-danger
        "
      >
        {message}
      </p>
    </div>
  );
}

// ==========================================
// MUTATION ERROR FORMATTING
// ==========================================

function getMutationErrorMessage(
  error,
  operation
) {
  const action =
    operation === "assign"
      ? "assign"
      : "remove";

  switch (error?.code) {
    case "permission":
      return (
        "The member is no longer eligible, " +
        "or your access has changed."
      );

    case "missing":
      return (
        "The task or assignment is no longer " +
        "available. Review the latest members."
      );

    case "conflict":
      return (
        "The assignment has changed. " +
        "Review the latest member collection."
      );

    case "committed":
      return (
        "The operation was saved, but the " +
        "latest member collection could not " +
        "be retrieved."
      );

    case "uncertain":
      return (
        "The operation outcome could not be " +
        "confirmed. Review the latest members " +
        "before trying again."
      );

    case "rejected":
      return (
        error.message ||
        "The operation was rejected. Please try again."
      );

    default:
      return (
        error?.message ||
        `Unable to ${action} the selected member.`
      );
  }
}

// ==========================================
// INITIAL MEMBER STATE
// ==========================================

const INITIAL_MEMBER_STATE = {
  status: "loading",
  collection: null,
  error: "",
  sourceTasks: null,
  sourceRetrieve: null,
  sourceRetryCount: null,
};

// ==========================================
// TASK MEMBERS CONTENT
// ==========================================

function TaskMembersContent({
  taskId,
  isProcessing = false,
  onProcessingChange,
  onNotify,
}) {
  const {
    tasks,
    isManager,
    isLoading: isTasksLoading,
    error: tasksError,
    getTaskMembers,
    getTaskMembersSnapshot,
    assignTaskMember,
    removeTaskMember,
    refreshTasks,
  } = useTasks();

  const searchId = useId();

  const [search, setSearch] =
    useState("");

  const [state, setState] =
    useState(INITIAL_MEMBER_STATE);

  const [retryCount, setRetryCount] =
    useState(0);

  const [activeMutation, setActiveMutation] =
    useState(null);

  const [mutationError, setMutationError] =
    useState("");

  const requestRef = useRef(0);
  const activeRequestRef = useRef(null);
  const hasLoadedRef = useRef(false);

  const lifecycleRef = useRef(null);
  const mutationRef = useRef(null);

  // ==========================================
  // DERIVED TASK STATE
  // ==========================================

  const task =
    !isTasksLoading && !tasksError
      ? tasks.find(
          (item) => item.id === taskId
        ) ?? null
      : null;

  const canRead =
    isManager &&
    !isTasksLoading &&
    !tasksError &&
    Boolean(task);

  const isBusy =
    isProcessing ||
    activeMutation !== null;

  const isCurrentSource =
    state.sourceTasks === tasks &&
    state.sourceRetrieve ===
      getTaskMembersSnapshot &&
    state.sourceRetryCount === retryCount;

  const hasCurrentCollection =
    canRead &&
    isCurrentSource &&
    state.status === "success";

  const hasCurrentError =
    canRead &&
    isCurrentSource &&
    state.status === "error";

  const assignedMembers =
    hasCurrentCollection
      ? state.collection.assignedMembers
      : [];

  const availableMembers =
    hasCurrentCollection
      ? state.collection.availableMembers
      : [];

  const normalizedSearch =
    search.trim().toLowerCase();

  const filteredMembers =
    availableMembers.filter((member) =>
      [
        member.name,
        member.email,
        member.role,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch)
    );

  const actionsDisabled =
    isBusy ||
    !canRead ||
    !hasCurrentCollection;

  // ==========================================
  // COMPONENT LIFECYCLE
  // ==========================================

  useLayoutEffect(() => {
    const lifecycle = {};

    lifecycleRef.current = lifecycle;

    return () => {
      lifecycleRef.current = null;
      mutationRef.current = null;
    };
  }, [taskId]);

  // ==========================================
  // INVALIDATE OUTDATED READ REQUESTS
  // ==========================================

  useLayoutEffect(() => {
    return () => {
      requestRef.current += 1;
      activeRequestRef.current = null;
    };
  }, [
    taskId,
    tasks,
    canRead,
    retryCount,
    getTaskMembers,
    getTaskMembersSnapshot,
  ]);

  // ==========================================
  // LOAD TASK MEMBERS
  // ==========================================

  useEffect(() => {
    if (!canRead) {
      return;
    }

    const requestId =
      ++requestRef.current;

    const request = {
      id: requestId,
    };

    activeRequestRef.current = request;

    function isActive() {
      return (
        requestRef.current === requestId &&
        activeRequestRef.current === request
      );
    }

    function assertActive() {
      if (!isActive()) {
        throw taskMutationError(
          "scope",
          "The member request is no longer active."
        );
      }
    }

    const source = {
      sourceTasks: tasks,
      sourceRetrieve:
        getTaskMembersSnapshot,
      sourceRetryCount: retryCount,
    };

    async function loadMembers() {
      if (!isActive()) {
        return;
      }

      setState({
        status: "loading",
        collection: null,
        error: "",
        ...source,
      });

      try {
        const retrieve =
          hasLoadedRef.current
            ? getTaskMembersSnapshot
            : getTaskMembers;

        const result = await retrieve(
          taskId,
          {
            assertActive,
          }
        );

        assertActive();

        if (
          result?.taskId !== taskId ||
          !Array.isArray(
            result.assignedMembers
          ) ||
          !Array.isArray(
            result.availableMembers
          )
        ) {
          throw new Error(
            "Invalid task member collection."
          );
        }

        hasLoadedRef.current = true;

        setState({
          status: "success",
          collection: result,
          error: "",
          ...source,
        });
      } catch (error) {
        if (!isActive()) {
          return;
        }

        setState({
          status: "error",
          collection: null,
          error:
            error?.message ||
            "Unable to load task members.",
          ...source,
        });
      }
    }

    const timeoutId = setTimeout(() => {
      void loadMembers();
    }, 0);

    return () => {
      clearTimeout(timeoutId);

      if (
        activeRequestRef.current === request
      ) {
        activeRequestRef.current = null;
      }

      requestRef.current += 1;
    };
  }, [
    taskId,
    tasks,
    canRead,
    retryCount,
    getTaskMembers,
    getTaskMembersSnapshot,
  ]);

  // ==========================================
  // REFRESH MEMBER COLLECTION
  // ==========================================

  function refreshMembers() {
    if (isBusy || mutationRef.current) {
      return;
    }

    setRetryCount(
      (count) => count + 1
    );
  }

  // ==========================================
  // SHARED ASSIGNMENT MUTATION HANDLER
  // ==========================================

  async function handleMemberMutation(
    operation,
    member
  ) {
    if (
      actionsDisabled ||
      mutationRef.current ||
      !member?.id
    ) {
      return;
    }

    if (
      operation !== "assign" &&
      operation !== "remove"
    ) {
      return;
    }

    const isAssigning =
      operation === "assign";

    const currentMember = (
      isAssigning
        ? availableMembers
        : assignedMembers
    ).find(
      (item) => item.id === member.id
    );

    if (!currentMember) {
      return;
    }

    // Require the exact assignment identity
    // when removing an existing member.

    if (
      !isAssigning &&
      (
        !currentMember.assignmentId ||
        currentMember.assignmentId !==
          member.assignmentId
      )
    ) {
      setMutationError(
        "The assignment has changed. Refresh the member list."
      );

      setRetryCount(
        (count) => count + 1
      );

      return;
    }

    const lifecycle =
      lifecycleRef.current;

    if (!lifecycle) {
      return;
    }

    const mutation = {
      operation,
      memberId: currentMember.id,
    };

    // Synchronous protection against
    // duplicate and overlapping operations.

    mutationRef.current = mutation;

    setActiveMutation(mutation);
    setMutationError("");

    onProcessingChange?.(true);

    function isActive() {
      return (
        lifecycleRef.current === lifecycle &&
        mutationRef.current === mutation
      );
    }

    function assertActive() {
      if (!isActive()) {
        throw taskMutationError(
          "scope",
          "The assignment request is no longer active."
        );
      }
    }

    try {
      let result;

      // ======================================
      // ASSIGN MEMBER
      // ======================================

      if (isAssigning) {
        result = await assignTaskMember(
          taskId,
          currentMember.id,
          {
            assertActive,
          }
        );
      }

      // ======================================
      // REMOVE MEMBER
      // ======================================

      else {
        result = await removeTaskMember(
          taskId,
          currentMember.id,
          {
            expectedAssignmentId:
              currentMember.assignmentId,

            assertActive,
          }
        );
      }

      assertActive();

      // Verify the mutation response.

      if (
        !result?.success ||
        result.taskId !== taskId ||
        !Array.isArray(
          result.assignedMembers
        ) ||
        !Array.isArray(
          result.availableMembers
        )
      ) {
        throw taskMutationError(
          "uncertain",
          "The assignment operation could not be confirmed."
        );
      }

      // ======================================
      // CONFIRM ASSIGNMENT
      // ======================================

      if (isAssigning) {
        if (
          result.assignedUserId !==
            currentMember.id ||
          !result.assignmentId
        ) {
          throw taskMutationError(
            "uncertain",
            "The new assignment identity could not be confirmed."
          );
        }

        const assignmentExists =
          result.assignedMembers.some(
            (item) =>
              item.id === currentMember.id &&
              item.assignmentId ===
                result.assignmentId
          );

        if (assignmentExists) {
          onNotify?.({
            type: "success",
            title: "Member assigned",
          });
        } else {
          setMutationError(
            "The assignment was saved, but the member collection has changed. Review the latest members."
          );
        }
      }

      // ======================================
      // CONFIRM REMOVAL
      // ======================================

      else {
        if (
          result.removedUserId !==
            currentMember.id ||
          result.removedAssignmentId !==
            currentMember.assignmentId
        ) {
          throw taskMutationError(
            "uncertain",
            "The removed assignment identity could not be confirmed."
          );
        }

        const memberStillAssigned =
          result.assignedMembers.some(
            (item) =>
              item.id === currentMember.id
          );

        if (!memberStillAssigned) {
          onNotify?.({
            type: "success",
            title: "Member removed",
          });
        } else {
          setMutationError(
            "The original assignment was removed, but the member has been assigned again. Review the latest members."
          );
        }
      }
    } catch (error) {
      if (!isActive()) {
        return;
      }

      // Do not display stale notifications
      // after a scope change.

      if (error?.code === "scope") {
        return;
      }

      setMutationError(
        getMutationErrorMessage(
          error,
          operation
        )
      );
    } finally {
      if (isActive()) {
        mutationRef.current = null;

        setActiveMutation(null);

        // Refresh the confirmed collection.
        // Never automatically retry a mutation.

        setRetryCount(
          (count) => count + 1
        );

        onProcessingChange?.(false);
      }
    }
  }

  // ==========================================
  // ASSIGN MEMBER HANDLER
  // ==========================================

  function handleAssignMember(member) {
    return handleMemberMutation(
      "assign",
      member
    );
  }

  // ==========================================
  // REMOVE MEMBER HANDLER
  // ==========================================

  function handleRemoveMember(member) {
    return handleMemberMutation(
      "remove",
      member
    );
  }

  // ==========================================
  // ACCESS UNAVAILABLE
  // ==========================================

  if (!isManager) {
    return (
      <div
        role="alert"
        className="py-8 text-center"
      >
        <CircleAlert
          size={28}
          className="mx-auto text-danger"
          aria-hidden="true"
        />

        <p className="mt-3 text-sm font-medium">
          Access unavailable
        </p>

        <p className="mt-1 text-sm text-muted">
          You do not have permission to
          manage task members.
        </p>
      </div>
    );
  }

  // ==========================================
  // TASK SYNCHRONIZATION
  // ==========================================

  if (isTasksLoading) {
    return (
      <MemberLoadingState
        message={
          activeMutation?.operation === "assign"
            ? "Assigning member..."
            : activeMutation?.operation === "remove"
              ? "Removing member..."
              : "Synchronizing task information..."
        }
      />
    );
  }

  // ==========================================
  // TASK UNAVAILABLE
  // ==========================================

  if (tasksError || !task) {
    return (
      <div
        role="alert"
        className="
          flex flex-col items-center
          gap-3 py-8 text-center
        "
      >
        <CircleAlert
          size={28}
          className="text-danger"
          aria-hidden="true"
        />

        <h3 className="font-semibold text-foreground">
          Task unavailable
        </h3>

        <p className="text-sm text-muted">
          This task may have been removed
          or is no longer accessible.
        </p>
        {tasksError && (
          <Button variant="outline" size="sm" onClick={() => refreshTasks()} disabled={isBusy}>
            Try Again
          </Button>
        )}
      </div>
    );
  }

  // ==========================================
  // MEMBER MANAGEMENT INTERFACE
  // ==========================================

  return (
    <div
      className="min-w-0 space-y-6"
      aria-busy={
        isBusy ||
        (
          !hasCurrentCollection &&
          !hasCurrentError
        )
      }
    >
      {/* Task information */}

      <div
        className="
          min-w-0 space-y-2 rounded-lg
          bg-neutral-soft p-4
        "
      >
        <p className="text-xs font-medium text-muted">
          Task
        </p>

        <h3
          className="
            wrap-break-word font-semibold
            text-foreground
          "
        >
          {task.title}
        </h3>

        <div
          className="
            flex min-w-0 items-center
            gap-2 text-sm text-muted
          "
        >
          <Folder
            size={16}
            className="shrink-0"
            aria-hidden="true"
          />

          <span className="min-w-0 wrap-break-word">
            {task.projectName}
          </span>
        </div>
      </div>

      {/* Mutation error */}

      {mutationError && (
        <MemberErrorMessage
          message={mutationError}
        />
      )}

      {/* Loading state */}

      {!hasCurrentCollection &&
        !hasCurrentError && (
          <MemberLoadingState
            message={
              activeMutation?.operation === "assign"
                ? "Assigning member..."
                : activeMutation?.operation === "remove"
                  ? "Removing member..."
                  : "Loading project members..."
            }
          />
        )}

      {/* Member retrieval error */}

      {hasCurrentError && (
        <div
          role="alert"
          className="
            flex flex-col items-center
            gap-3 rounded-lg border
            border-danger/20
            bg-danger-soft p-4 text-center
          "
        >
          <CircleAlert
            size={24}
            className="text-danger"
            aria-hidden="true"
          />

          <p className="text-sm font-medium text-danger">
            Unable to load task members
          </p>

          <p className="wrap-break-word text-sm text-muted">
            {state.error}
          </p>

          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            disabled={isBusy}
            onClick={refreshMembers}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Confirmed member collection */}

      {hasCurrentCollection && (
        <>
          {/* Assigned members */}

          <MemberSection
            title="Assigned Members"
            members={assignedMembers}
            assigned
            disabled={actionsDisabled}
            processingMemberId={
              activeMutation?.operation === "remove"
                ? activeMutation.memberId
                : null
            }
            emptyTitle="No assigned members"
            emptyDescription="
              Assign project members to
              start collaborating on this task.
            "
            onRemove={handleRemoveMember}
          />

          <div className="border-t border-border" />

          {/* Search available members */}

          <div className="space-y-2">
            <label
              htmlFor={searchId}
              className="
                text-sm font-medium
                text-foreground
              "
            >
              Search project members
            </label>

            <div className="relative">
              <Search
                size={18}
                className="
                  pointer-events-none
                  absolute left-3 top-1/2
                  -translate-y-1/2 text-muted
                "
                aria-hidden="true"
              />

              <input
                id={searchId}
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search by name or email..."
                disabled={isBusy}
                className="
                  h-10 w-full min-w-0
                  rounded-lg border
                  border-border bg-surface
                  pl-10 pr-3 text-sm
                  text-foreground outline-none
                  placeholder:text-muted
                  focus:border-primary
                  focus:ring-2
                  focus:ring-primary/20
                  disabled:opacity-70
                "
              />
            </div>
          </div>

          {/* Available members */}

          <MemberSection
            title="Available Members"
            members={filteredMembers}
            totalCount={availableMembers.length}
            disabled={actionsDisabled}
            processingMemberId={
              activeMutation?.operation === "assign"
                ? activeMutation.memberId
                : null
            }
            emptyIcon={
              normalizedSearch
                ? SearchX
                : Users
            }
            emptyTitle={
              normalizedSearch
                ? "No matching members"
                : "No available members"
            }
            emptyDescription={
              normalizedSearch
                ? "Try a different search."
                : "All eligible project members are assigned, or this project has no eligible members."
            }
            onAssign={handleAssignMember}
          />
        </>
      )}
    </div>
  );
}

// ==========================================
// TASK MEMBERS DIALOG
// ==========================================

function TaskMembersDialog({
  open,
  taskId,
  onClose,
  isProcessing,
  onProcessingChange,
  onNotify,
}) {
  const [isMutating, setIsMutating] =
    useState(false);

  const processingRef = useRef(false);

  const isBusy =
    isProcessing || isMutating;

  function handleProcessingChange(processing) {
    processingRef.current = processing;

    setIsMutating(processing);
    onProcessingChange?.(processing);
  }

  function handleClose() {
    if (
      isProcessing ||
      processingRef.current
    ) {
      return;
    }

    onClose?.();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Manage Assignees"
      description="Manage project members assigned to this task."
      size="lg"
      dismissalLocked={isBusy}
      footer={
        <div className="flex justify-end">
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={handleClose}
          >
            Close
          </Button>
        </div>
      }
    >
      {open && (
        <TaskMembersContent
          taskId={taskId}
          isProcessing={isProcessing}
          onProcessingChange={
            handleProcessingChange
          }
          onNotify={onNotify}
        />
      )}
    </Modal>
  );
}

// ==========================================
// TASK MEMBERS MODAL
// ==========================================

export default function TaskMembersModal({
  open = false,
  taskId,
  onClose,
  isProcessing = false,
  onProcessingChange,
  onNotify,
}) {
  const {
    scopeKey,
    isManager,
  } = useTasks();

  const canOpen =
    open &&
    isManager &&
    Boolean(scopeKey) &&
    Boolean(taskId);

  return (
    <TaskMembersDialog
      key={JSON.stringify([
        scopeKey,
        taskId,
        canOpen,
      ])}
      open={canOpen}
      taskId={taskId}
      onClose={onClose}
      isProcessing={isProcessing}
      onProcessingChange={onProcessingChange}
      onNotify={onNotify}
    />
  );
}
