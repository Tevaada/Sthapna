"use client";

import { useRouter } from "next/navigation";

import {
  ChevronDown,
  UserRound,
  Layers,
} from "lucide-react";

import Avatar from "@/components/ui/Avatar";

import {
  Dropdown,
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/overlay";

export default function ProfileMenu({
  user,
  workspaceId,
}) {
  const router = useRouter();

  return (
    <Dropdown
      label="Open profile menu"
      align="right"
      contentClassName="w-60"
      trigger={
        <div className="flex items-center gap-2">

          <Avatar
            name={user.name}
            src={user.avatar}
            size="sm"
          />

          <div className="hidden max-w-32 text-left lg:block">

            <p className="truncate text-sm font-medium text-foreground">
              {user.name}
            </p>

            <p className="truncate text-xs text-muted">
              {user.role}
            </p>

          </div>

          <ChevronDown
            size={14}
            className="shrink-0"
            aria-hidden="true"
          />

        </div>
      }
    >

      <div className="px-3 py-3">

        <p className="truncate text-sm font-semibold text-foreground">
          {user.name}
        </p>

        <p className="truncate text-xs text-muted">
          {user.email}
        </p>

      </div>

      <DropdownSeparator />

      <DropdownItem
        icon={UserRound}
        onClick={() =>
          router.push(
            `/workspaces/${workspaceId}/settings`
          )
        }
      >
        Profile Settings
      </DropdownItem>

      <DropdownItem
        icon={Layers}
        onClick={() => router.push("/workspaces")}
      >
        My Workspaces
      </DropdownItem>

    </Dropdown>
  );
}