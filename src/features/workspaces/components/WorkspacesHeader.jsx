"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

import {
  Layers,
  ChevronDown,
  LogOut,
} from "lucide-react";

import Avatar from "@/components/ui/Avatar";

import {
  Dropdown,
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/overlay";

import { useAuth } from "@/features/auth/context/AuthProvider";
import { useToast } from "@/components/ui/feedback/ToastProvider";

export default function WorkspacesHeader() {
  const router = useRouter();

  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const loggingOutRef = useRef(false);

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

  const roleLabel =
    user?.role === "teacher" ? "Teacher" : "Student";

  return (
    <header className="border-b border-border bg-surface">
      <div
        className="
          mx-auto flex h-header max-w-[1600px]
          items-center justify-between gap-4
          px-4 sm:px-6 xl:px-page
        "
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-lg bg-primary text-white
            "
          >
            <Layers size={23} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <p className="text-lg font-bold text-foreground">
              Sthapna
            </p>

            <p className="hidden text-xs text-muted sm:block">
              Build Ideas Into Reality
            </p>
          </div>
        </div>

        {user && (
          <Dropdown
            label="Open account menu"
            align="right"
            contentClassName="w-60"
            trigger={
              <div className="flex items-center gap-2">
                <Avatar
                  name={user.fullName}
                  src={user.avatar}
                  size="sm"
                />

                <div className="hidden max-w-32 text-left sm:block">
                  <p className="truncate text-sm font-medium text-foreground">
                    {user.fullName}
                  </p>

                  <p className="text-xs text-muted">
                    {roleLabel}
                  </p>
                </div>

                <ChevronDown size={14} aria-hidden="true" />
              </div>
            }
          >
            <div className="space-y-1 px-3 py-3">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.fullName}
              </p>

              <p className="truncate text-xs text-muted">
                {user.email}
              </p>

              <p className="text-xs font-medium text-primary">
                {roleLabel}
              </p>
            </div>

            <DropdownSeparator />

            <DropdownItem
              icon={LogOut}
              disabled={isLoggingOut}
              onClick={handleLogout}
            >
              <span className="text-danger">
                {isLoggingOut ? "Signing out..." : "Sign out"}
              </span>
            </DropdownItem>
          </Dropdown>
        )}
      </div>
    </header>
  );
}