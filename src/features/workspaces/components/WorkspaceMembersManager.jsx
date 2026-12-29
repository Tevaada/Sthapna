"use client";

import { useSearchParams } from "next/navigation";
import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import {
  Users,
  Search,
  LoaderCircle,
  CircleAlert,
  RefreshCw,
  TriangleAlert,
  UserMinus,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import Modal from "@/components/ui/overlay/Modal";

import { useToast } from "@/components/ui/feedback/ToastProvider";

import { useWorkspaces } from "../context/WorkspaceProvider";

import {
  canInviteMembers,
  canRemoveMember,
} from "../utils/workspacePermissions";

import WorkspaceMemberList from "./WorkspaceMemberList";
import WorkspaceInviteCode from "./WorkspaceInviteCode";

export default function WorkspaceMembersManager({
  workspaceId,
}) {
  const { showToast } = useToast();

  const {
    getWorkspaceById,
    getWorkspaceMembers,
    removeWorkspaceMember,
    storageRevision,
  } = useWorkspaces();

  const result = getWorkspaceById(workspaceId);

  const workspace = result?.workspace;
  const currentMembership = result?.membership;

  const [members, setMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedMember, setSelectedMember] =
    useState(null);

  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const requestRef = useRef(0);
  const removingRef = useRef(false);

  // Retrieve workspace members.

  const loadMembers = useCallback(async () => {
    const requestId = ++requestRef.current;

    setIsLoading(true);
    setError("");

    try {
      const data = await getWorkspaceMembers(
        workspaceId
      );

      if (requestId !== requestRef.current) {
        return;
      }

      setMembers(data);
    } catch (error) {
      if (requestId !== requestRef.current) {
        return;
      }

      setError(
        error.message ||
          "Unable to load workspace members."
      );
    } finally {
      if (requestId === requestRef.current) {
        setIsLoading(false);
      }
    }
  }, [workspaceId, getWorkspaceMembers]);

  // Load members when the component opens.

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadMembers();
    }, 0);

    return () => {
      clearTimeout(timeout);
      requestRef.current += 1;
    };
  }, [loadMembers, storageRevision]);

  // Search members by name or email.

  const normalizedQuery =
    searchQuery.trim().toLowerCase();

  const role = useSearchParams().get("role");
  const filteredMembers = members.filter(
    (member) => {
      if ((role === "teacher" || role === "student") && member.user?.role !== role) return false;
      const fullName =
        member.user?.fullName || "Unknown user";

      const email = member.user?.email || "";

      return (
        fullName.toLowerCase().includes(
          normalizedQuery
        ) ||
        email.toLowerCase().includes(
          normalizedQuery
        )
      );
    }
  );

  // Open removal confirmation.

  function handleOpenRemoveModal(member) {
    if (
      removingRef.current ||
      !canRemoveMember(
        currentMembership,
        member
      )
    ) {
      return;
    }

    setRemoveError("");
    setSelectedMember(member);
  }

  // Close removal confirmation.

  const handleCloseRemoveModal = useCallback(() => {
    if (removingRef.current) return;

    setSelectedMember(null);
    setRemoveError("");
  }, []);

  // Remove selected member.

  async function handleRemoveMember() {
    if (
      !selectedMember ||
      removingRef.current ||
      !canRemoveMember(
        currentMembership,
        selectedMember
      )
    ) {
      return;
    }

    removingRef.current = true;

    setIsRemoving(true);
    setRemoveError("");

    const memberToRemove = selectedMember;

    try {
      await removeWorkspaceMember(
        workspaceId,
        memberToRemove.id
      );

      // Update the visible member list.

      setMembers((previous) =>
        previous.filter(
          (member) =>
            member.id !== memberToRemove.id
        )
      );

      setSelectedMember(null);

      showToast({
        type: "success",
        title: "Member removed",
        description:
          `${memberToRemove.user?.fullName || "The member"} has been removed from the workspace.`,
      });

      // Retrieve the latest membership information.

      await loadMembers();
    } catch (error) {
      setRemoveError(
        error.message ||
          "Unable to remove member. Please try again."
      );
    } finally {
      removingRef.current = false;
      setIsRemoving(false);
    }
  }

  if (!workspace || !currentMembership) {
    return null;
  }

  return (
    <div className="space-y-6">

      {/* Members Section */}

      <Card className="p-5 sm:p-card">

        <div
          className="
            mb-6 flex flex-col gap-4
            lg:flex-row lg:items-center
            lg:justify-between
          "
        >
          <div>
            <div className="flex items-center gap-2">
              <Users
                size={22}
                className="text-primary"
                aria-hidden="true"
              />

              <h2 className="text-lg font-semibold text-foreground">
                Team Members
              </h2>
            </div>

            <p className="mt-2 text-sm text-muted">
              View and manage people who have
              access to this workspace.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={loadMembers}
            disabled={isLoading || isRemoving}
          >
            Refresh
          </Button>
        </div>

        {/* Search */}

        <div className="mb-5 w-full sm:max-w-sm">
          <Input
            name="memberSearch"
            type="search"
            icon={Search}
            placeholder="Search members..."
            aria-label="Search members"
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
            disabled={isLoading || isRemoving}
          />
        </div>

        {/* Loading State */}

        {isLoading ? (
          <div
            role="status"
            className="
              flex min-h-60 flex-col
              items-center justify-center gap-3
            "
          >
            <LoaderCircle
              size={30}
              className="animate-spin text-primary"
              aria-hidden="true"
            />

            <p className="text-sm text-muted">
              Loading workspace members...
            </p>
          </div>
        ) : error ? (

          /* Error State */

          <div
            role="alert"
            className="
              flex min-h-60 flex-col
              items-center justify-center
              rounded-lg border border-border
              p-6 text-center
            "
          >
            <CircleAlert
              size={30}
              className="text-danger"
              aria-hidden="true"
            />

            <h3 className="mt-4 font-semibold text-foreground">
              Unable to load members
            </h3>

            <p className="mt-2 text-sm text-muted">
              {error}
            </p>

            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              className="mt-4"
              onClick={loadMembers}
              disabled={isRemoving}
            >
              Try Again
            </Button>
          </div>
        ) : (

          /* Member List */

          <>
            <WorkspaceMemberList
              members={filteredMembers}
              currentMembership={currentMembership}
              searchQuery={searchQuery}
              onRemove={handleOpenRemoveModal}
              disabled={isRemoving}
            />

            <p
              aria-live="polite"
              className="mt-4 text-sm text-muted"
            >
              Showing {filteredMembers.length} of{" "}
              {members.length}{" "}
              {members.length === 1
                ? "member"
                : "members"}
            </p>
          </>
        )}

      </Card>

      {/* Owner-only Invitation Section */}

      {canInviteMembers(currentMembership) && (
        <Card className="p-5 sm:p-card">
          <h2 className="text-lg font-semibold text-foreground">
            Invite Team Members
          </h2>

          <p className="mb-5 mt-2 text-sm text-muted">
            Share your invitation code with people
            you want to join this workspace.
          </p>

          <div className="max-w-md">
            <WorkspaceInviteCode
              inviteCode={workspace.inviteCode}
            />
          </div>
        </Card>
      )}

      {/* Removal Confirmation */}

      <Modal
        open={Boolean(selectedMember)}
        onClose={handleCloseRemoveModal}
        title="Remove Member"
        description="Manage access to your workspace."
        size="md"
        dismissalLocked={isRemoving}
      >
        {selectedMember && (
          <div className="space-y-5">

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

              <div>
                <p className="font-semibold text-foreground">
                  Remove{" "}
                  {selectedMember.user?.fullName ||
                    "this member"}
                  ?
                </p>

                <p className="mt-2 text-sm leading-relaxed text-muted">
                  This member will lose access to
                  the workspace. Their account will
                  not be deleted.
                </p>
              </div>
            </div>

            {removeError && (
              <div
                role="alert"
                className="
                  rounded-lg border border-danger/20
                  bg-danger-soft p-3
                  text-sm text-danger
                "
              >
                {removeError}
              </div>
            )}

            <div
              className="
                flex flex-col-reverse gap-3
                border-t border-border pt-5
                sm:flex-row sm:justify-end
              "
            >
              <Button
                variant="outline"
                onClick={handleCloseRemoveModal}
                disabled={isRemoving}
              >
                Cancel
              </Button>

              <Button
                variant="danger"
                icon={UserMinus}
                onClick={handleRemoveMember}
                loading={isRemoving}
                loadingText="Removing..."
              >
                Remove Member
              </Button>
            </div>

          </div>
        )}
      </Modal>

    </div>
  );
}
