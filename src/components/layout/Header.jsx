
"use client";

import { Menu } from "lucide-react";

import NotificationButton from "./NotificationButton";
import ProfileMenu from "./ProfileMenu";

import { useAuth } from "@/features/auth/context/AuthProvider";

export default function Header({
  workspace,
  onOpenMenu,
  isMobileMenuOpen = false,
}) {
  const { user } = useAuth();

  return (
    <header
      className="
        flex h-header shrink-0
        items-center justify-between
        gap-2 border-b border-border
        bg-surface px-3
        sm:gap-4 sm:px-4
        lg:px-6
      "
    >

      {/* Left Section */}

      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">

        {/* Mobile Navigation Button */}

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-haspopup="dialog"
          className="
            flex h-11 w-11 shrink-0
            items-center justify-center
            rounded-md text-muted
            transition-colors
            hover:bg-neutral-soft
            hover:text-primary
            md:hidden
          "
        >
          <Menu size={24} aria-hidden="true" />
        </button>

        {/* Workspace Information */}

        <div className="min-w-0">

          <h2
            title={workspace.name}
            className="
              truncate text-sm font-semibold
              text-foreground sm:text-base
            "
          >
            {workspace.name}
          </h2>

          <p className="truncate text-xs text-muted">
            {workspace.members}{" "}
            {workspace.members === 1
              ? "Member"
              : "Members"}
          </p>

        </div>

      </div>

      {/* Right Section */}

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">

        <NotificationButton
          workspaceId={workspace.id}
          unreadCount={3}
        />

        <div
          aria-hidden="true"
          className="hidden h-8 w-px bg-border sm:block"
        />

        {user && (
          <ProfileMenu
            user={user}
            workspaceId={workspace.id}
          />
        )}

      </div>

    </header>
  );
}
