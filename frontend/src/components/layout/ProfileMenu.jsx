
"use client";

import { useRouter } from "next/navigation";

import { ChevronDown, LogOut, LoaderCircle, UserRound } from "lucide-react";

import Avatar from "@/components/ui/Avatar";

import {
  Dropdown,
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/overlay";

import { useSignOut } from "@/features/auth/hooks/useSignOut";

export default function ProfileMenu({
  user,
}) {
  const router = useRouter();

  const { signOut, isLoggingOut } = useSignOut();

  const roleLabels = {
    student: "Student",
    teacher: "Teacher",
  };

  const roleLabel = roleLabels[user.role] || "Member";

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

      <DropdownItem icon={UserRound} onClick={() => router.push("/account")}>
        Account settings
      </DropdownItem>

      <DropdownItem
        icon={isLoggingOut ? LoaderCircle : LogOut}
        disabled={isLoggingOut}
        onClick={signOut}
      >
        <span className="text-danger">
          {isLoggingOut ? "Signing out..." : "Sign out"}
        </span>
      </DropdownItem>

    </Dropdown>
  );
}
