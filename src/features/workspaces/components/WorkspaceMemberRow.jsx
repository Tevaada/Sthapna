import { UserMinus } from "lucide-react";

import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

import {
  canRemoveMember,
} from "../utils/workspacePermissions";

export default function WorkspaceMemberRow({
  member,
  currentMembership,
  onRemove,
  disabled = false,
}) {
  const profile = member.user;

  const fullName =
    profile?.fullName || "Unknown user";

  const isOwner = member.role === "owner";

  const isCurrentUser =
    member.userId === currentMembership?.userId;

  const accountRole =
    profile?.role === "teacher"
      ? "Teacher"
      : profile?.role === "student"
        ? "Student"
        : "Unknown";

  const joinedDate = new Date(
    member.joinedAt
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <tr className="border-b border-border last:border-b-0">

      {/* Member Profile */}

      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <Avatar
            name={fullName}
            src={profile?.avatar}
            size="md"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-medium text-foreground">
                {fullName}
              </p>

              {isCurrentUser && (
                <span className="text-xs text-muted">
                  (You)
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-muted">
              {profile?.email || "Profile unavailable"}
            </p>
          </div>
        </div>
      </td>

      {/* Account Type */}

      <td className="px-5 py-4">
        <span className="text-sm text-muted">
          {accountRole}
        </span>
      </td>

      {/* Workspace Role */}

      <td className="px-5 py-4">
        <Badge
          variant={isOwner ? "primary" : "outline"}
        >
          {isOwner ? "Owner" : "Member"}
        </Badge>
      </td>

      {/* Joined Date */}

      <td className="whitespace-nowrap px-5 py-4">
        <span className="text-sm text-muted">
          {joinedDate}
        </span>
      </td>

      {/* Actions */}

      <td className="px-5 py-4 text-right">
        {canRemoveMember(
          currentMembership,
          member
        ) ? (
          <Button
            variant="ghost"
            size="sm"
            icon={UserMinus}
            className="text-danger hover:bg-danger-soft"
            onClick={() => onRemove(member)}
            disabled={disabled}
            aria-label={`Remove ${fullName}`}
          >
            Remove
          </Button>
        ) : (
          <span className="text-sm text-muted">
            —
          </span>
        )}
      </td>

    </tr>
  );
}