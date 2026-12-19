
"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

import {
  ChevronDown,
  UserRound,
  Layers,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import Avatar from "@/components/ui/Avatar";

import {
  Dropdown,
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/overlay";

import { useAuth } from "@/features/auth/context/AuthProvider";
import { useToast } from "@/components/ui/feedback/ToastProvider";

export default function ProfileMenu({
  user,
  workspaceId,
}) {
  const router = useRouter();

  const { logout } = useAuth();
  const { showToast } = useToast();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const loggingOutRef = useRef(false);

  const roleLabels = {
    student: "Student",
    teacher: "Teacher",
  };

  const roleLabel = roleLabels[user.role] || "Member";

  async function handleLogout() {
    if (loggingOutRef.current) return;

    loggingOutRef.current = true;
    setIsLoggingOut(true);

    try {
      await logout();

      showToast({
        type: "success",
        title: "Signed out successfully",
        description: "See you again soon!",
      });

      router.replace("/login");

    } catch {
      showToast({
        type: "error",
        title: "Unable to sign out",
        description: "Please try again.",
      });

    } finally {
      loggingOutRef.current = false;
      setIsLoggingOut(false);
    }
  }

  return (
    <Dropdown
      label="Open profile menu"
      align="right"
      contentClassName="w-60"
      trigger={
        <div className="flex items-center gap-2">

          <Avatar
            name={user.fullName}
            src={user.avatar}
            size="sm"
          />

          <div className="hidden max-w-32 text-left lg:block">

            <p className="truncate text-sm font-medium text-foreground">
              {user.fullName}
            </p>

            <p className="truncate text-xs text-muted">
              {roleLabel}
            </p>

          </div>

          {isLoggingOut ? (
            <LoaderCircle
              size={14}
              className="shrink-0 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              size={14}
              className="shrink-0"
              aria-hidden="true"
            />
          )}

        </div>
      }
    >

      {/* User Information */}

      <div className="space-y-1 px-3 py-3">

        <p
          title={user.fullName}
          className="truncate text-sm font-semibold text-foreground"
        >
          {user.fullName}
        </p>

        <p
          title={user.email}
          className="truncate text-xs text-muted"
        >
          {user.email}
        </p>

        <span
          className="
            mt-1 inline-flex rounded-full
            bg-primary-soft px-2 py-1
            text-xs font-medium text-primary
          "
        >
          {roleLabel}
        </span>

      </div>

      <DropdownSeparator />

      {/* Profile Settings */}

      <DropdownItem
        icon={UserRound}
        disabled={isLoggingOut}
        onClick={() => {
          if (loggingOutRef.current) return;

          router.push(
            `/workspaces/${workspaceId}/settings`
          );
        }}
      >
        Profile Settings
      </DropdownItem>

      {/* My Workspaces */}

      <DropdownItem
        icon={Layers}
        disabled={isLoggingOut}
        onClick={() => {
          if (loggingOutRef.current) return;

          router.push("/workspaces");
        }}
      >
        My Workspaces
      </DropdownItem>

      <DropdownSeparator />

      {/* Sign Out */}

      <DropdownItem
        icon={isLoggingOut ? LoaderCircle : LogOut}
        disabled={isLoggingOut}
        onClick={handleLogout}
      >
        <span className="text-danger">
          {isLoggingOut ? "Signing out..." : "Sign out"}
        </span>
      </DropdownItem>

    </Dropdown>
  );
}
