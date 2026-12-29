"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Bell, CalendarDays, LayoutGrid, LogOut, Settings, Users } from "lucide-react";

import { workspaceNavigation } from "@/constants/workspaceNavigation";
import BrandCube from "@/components/ui/BrandCube";
import { useSignOut } from "@/features/auth/hooks/useSignOut";
import { cn } from "@/lib/utils";
import useAcademicAccess from "@/features/tasks/hooks/useAcademicAccess";
import { useSchedule } from "@/features/schedule/ScheduleProvider";

function RailLink({ href, label, icon: Icon, active, onNavigate, count }) {
  return (
    <Link
      href={href}
      title={label}
      aria-current={active ? "page" : undefined}
      aria-label={count > 0 ? `${label}, ${count} unread` : undefined}
      onClick={onNavigate}
      className={cn(
        "flex min-h-[52px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[10px] px-0.5 py-1.5",
        "text-center text-[0.625rem] leading-[1.25] text-[#ded8f1] hover:bg-[#51436f] hover:text-white",
        "focus-visible:outline-white",
        active && "bg-[#554778] font-semibold text-white shadow-[inset_3px_0_#b9a7ff]"
      )}
    >
      <span className="relative">
        <Icon size={20} aria-hidden="true" />
        {count > 0 && <span aria-hidden="true" className="absolute -right-3 -top-1 min-w-4 rounded-full bg-[#b2a0ff] px-1 text-[0.625rem] font-bold text-sidebar">{count > 99 ? "99+" : count}</span>}
      </span>
      <span className="max-w-full break-words">{label}</span>
    </Link>
  );
}

function WorkspaceSettingsLink({ workspaceId, members, onNavigate }) {
  const pathname = usePathname();
  const section = useSearchParams().get("section");
  const base = `/workspaces/${workspaceId}/settings`;
  return <RailLink href={members ? base + "?section=members" : base} label={members ? "Members" : "Settings"}
    icon={members ? Users : Settings} active={pathname === base && (section === "members") === members}
    onNavigate={onNavigate} />;
}

export default function Sidebar({ workspaceId, onNavigate }) {
  const pathname = usePathname();
  const { signOut, isLoggingOut } = useSignOut();
  const { canAccessAssignments, canAccessReviews } = useAcademicAccess(workspaceId);
  const schedule = useSchedule();
  const unread = schedule?.notifications?.filter(({ read }) => !read).length;
  const workspaceFilter = workspaceId ? `?workspace=${encodeURIComponent(workspaceId)}` : "";
  const workspacesLink = { href: "/workspaces", label: "Workspaces", icon: LayoutGrid };
  const items = workspaceId ? workspaceNavigation.filter(({ available, path }) =>
    available &&
    (path !== "assignments" || canAccessAssignments) &&
    (path !== "review" || canAccessReviews)
  ) : [];

  function workspaceLink(item) {
    const href = `/workspaces/${workspaceId}/${item.path}`;
    return (
      <RailLink
        key={item.path}
        href={href}
        label={item.label}
        icon={item.icon}
        active={pathname === href || pathname.startsWith(`${href}/`)}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <nav aria-label="Primary navigation" className="flex h-full w-sidebar-compact shrink-0 flex-col bg-sidebar px-1.5 pb-2 text-white">
      <div className="grid h-header shrink-0 place-items-center">
        <span className="grid size-[46px] place-items-center rounded-[14px] bg-[#534572] sth-rail-brand" title="Sthapna">
          <BrandCube />
          <span className="sr-only">Sthapna</span>
        </span>
      </div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto py-2">
        <RailLink {...workspacesLink} active={pathname === "/workspaces"} onNavigate={onNavigate} />
        {items.filter((item) => !item.utility).sort((a, b) => {
          const order = ["dashboard", "projects", "tasks", "assignments", "review", "channels", "resources"];
          return order.indexOf(a.path) - order.indexOf(b.path);
        }).map(workspaceLink)}
        {workspaceId && <WorkspaceSettingsLink workspaceId={workspaceId} members onNavigate={onNavigate} />}
        <RailLink href={`/calendar${workspaceFilter}`} label="Calendar" icon={CalendarDays} active={pathname === "/calendar"} onNavigate={onNavigate} />
        <RailLink href={`/notifications${workspaceFilter}`} label="Notifications" icon={Bell} active={pathname === "/notifications" || pathname.endsWith("/notifications")} count={unread} onNavigate={onNavigate} />
      </div>
      <div className="shrink-0 border-t border-white/15 px-1 pt-2">
        {workspaceId ? <WorkspaceSettingsLink workspaceId={workspaceId} onNavigate={onNavigate} /> :
          <RailLink href="/account" label="Settings" icon={Settings} active={pathname === "/account"} onNavigate={onNavigate} />}
        <button type="button" title="Sign out" disabled={isLoggingOut} onClick={signOut}
          className="flex min-h-[48px] w-full flex-col items-center justify-center gap-1 rounded-[10px] text-[0.625rem] text-white/85 hover:bg-white/10 focus-visible:outline-white">
          <LogOut size={19} aria-hidden="true" /> Sign out
        </button>
      </div>
    </nav>
  );
}
