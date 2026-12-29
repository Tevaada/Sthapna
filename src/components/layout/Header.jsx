"use client";

import Link from "next/link";
import { ChevronRight, Menu } from "lucide-react";
import { usePathname } from "next/navigation";

import { workspaceNavigation } from "@/constants/workspaceNavigation";
import { useAuth } from "@/features/auth/context/AuthProvider";
import ProfileMenu from "./ProfileMenu";

export default function Header({ workspace, onOpenMenu, isMobileMenuOpen }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const section = workspaceNavigation.find(({ path }) => pathname.split("/")[3] === path);
  const globalTitle = { "/calendar": "Calendar", "/notifications": "Notifications", "/account": "Account Settings" }[pathname];
  const title = globalTitle ?? (pathname.endsWith("/notifications") ? "Notifications" : workspace ? section?.label ?? workspace.name : "My Workspaces");

  return (
    <header className="flex h-[62px] md:h-header shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-3 sm:px-5 lg:px-7">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-haspopup="dialog"
          className={`grid size-11 shrink-0 place-items-center rounded-md text-foreground hover:bg-primary-soft ${workspace ? "lg:hidden" : "md:hidden"}`}
        >
          <Menu size={22} aria-hidden="true" />
        </button>
        <div className="flex min-w-0 items-center gap-3">
          {workspace && section && (
            <><Link href={`/workspaces/${workspace.id}/dashboard`} className="hidden max-w-48 truncate text-sm text-muted hover:text-primary md:block">{workspace.name}</Link><ChevronRight size={15} className="hidden shrink-0 text-muted md:block" aria-hidden="true" /></>
          )}
          <h1 className="truncate text-lg font-bold tracking-tight text-foreground">{title}</h1>
        </div>
      </div>
      {user && <ProfileMenu user={user} />}
    </header>
  );
}
