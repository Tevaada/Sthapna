"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Folder } from "lucide-react";

import { Dropdown, DropdownItem } from "@/components/ui/overlay";
import { workspaceNavigation } from "@/constants/workspaceNavigation";
import { ASSIGNMENT_CATEGORIES, REVIEW_CATEGORIES, academicHref } from "@/features/tasks/utils/academicWorkflow";
import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { getWorkspaceProjects } from "@/features/projects/services/persistentProjectService";
import { WORKSPACE_PROJECT_CHANGE_EVENT } from "@/features/projects/storage/projectStorage";
import { entityIdentity } from "@/lib/entityIdentity";
import { CHANNELS, channelHref, isChannel } from "@/features/channels/channelModel";
import { RESOURCE_CATEGORIES, isResourceCategory, resourceHref } from "@/features/resources/resourceModel";

import { ContextNavigation, QueryNavigation } from "./ContextNavigation";
import { DASHBOARD_VIEWS, MEMBER_VIEWS, NOTIFICATION_VIEWS } from "@/constants/contextViews";

function ProjectLinks({ workspaceId, onNavigate, section = "projects" }) {
  const { user } = useAuth();
  const params = useSearchParams();
  const requested = params.get("project");
  const mine = section === "tasks" && params.get("view") === "mine";
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    if (!user) return;
    let request = 0;
    let mounted = true;
    function refresh() {
      const current = ++request;
      getWorkspaceProjects(user, workspaceId).then(({ projects }) => {
        if (mounted && current === request) setSnapshot({ user, workspaceId, projects });
      }, () => {
        if (mounted && current === request) setSnapshot(null);
      });
    }
    const timeout = setTimeout(refresh, 0);
    window.addEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      mounted = false;
      clearTimeout(timeout);
      window.removeEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [user, workspaceId]);
  const projects = snapshot?.user === user && snapshot?.workspaceId === workspaceId ? snapshot.projects : [];
  const base = `/workspaces/${workspaceId}/${section}`;
  const active = projects.some(({ id }) => id === requested) ? requested : null;
  const items = [{ id: "all", label: section === "tasks" ? "All tasks" : "All projects", href: base }];
  if (section === "tasks") items.push({ id: "mine", label: "My tasks", href: base + "?view=mine" });
  for (const { id, name } of projects) {
    const identity = entityIdentity(id, name);
    items.push({ id, label: name, href: base + "?project=" + encodeURIComponent(id),
      icon: <span style={identity.style} aria-hidden="true" className="sth-entity-tile grid size-6 shrink-0 place-items-center rounded text-[10px] font-bold">{identity.initials}</span> });
  }
  return <ContextNavigation label={section === "tasks" ? "Task views" : "Projects"} items={items} active={active ?? (mine ? "mine" : "all")} onNavigate={onNavigate} />;
}

function ChannelLinks({ workspaceId, onNavigate }) {
  const requested = useSearchParams().get("channel");
  const channel = isChannel(requested) ? requested : "announcements";
  return (
    <nav aria-label="Channels" className="mt-5 space-y-1 border-t border-border pt-3">
      {CHANNELS.map(([id, name]) => (
        <Link key={id} href={channelHref(workspaceId, id)} onClick={onNavigate}
          aria-current={id === channel ? "page" : undefined}
          className={`block rounded-md px-2 py-2 text-sm hover:bg-primary-soft hover:text-primary ${id === channel ? "bg-primary-soft font-semibold text-primary" : "text-foreground"}`}>
          {name}
        </Link>
      ))}
    </nav>
  );
}

function ResourceLinks({ workspaceId, onNavigate }) {
  const requested = useSearchParams().get("category");
  const category = isResourceCategory(requested) ? requested : "all";
  return (
    <nav aria-label="Resource categories" className="mt-5 space-y-1 border-t border-border pt-3">
      {[["all", "All resources"], ...RESOURCE_CATEGORIES].map(([id, name]) => (
        <Link key={id} href={resourceHref(workspaceId, id)} onClick={onNavigate}
          aria-current={id === category ? "page" : undefined}
          className={`block rounded-md px-2 py-2 text-sm hover:bg-primary-soft hover:text-primary ${id === category ? "bg-primary-soft font-semibold text-primary" : "text-foreground"}`}>
          {name}
        </Link>
      ))}
    </nav>
  );
}

function AcademicLinks({ workspaceId, section, onNavigate }) {
  const params = useSearchParams();
  const categories = section === "review" ? REVIEW_CATEGORIES : ASSIGNMENT_CATEGORIES;
  const selected = categories.some(([id]) => id === params.get("category")) ? params.get("category") : categories[0][0];
  return <nav aria-label="Status filters" className="mt-4 space-y-1">
    {categories.map(([id, label]) => <Link key={id} onClick={onNavigate} aria-current={id === selected ? "page" : undefined}
      href={academicHref(`/workspaces/${workspaceId}/${section}`, {category: id, project: params.get("project"), q: params.get("q")})}
      className={`block rounded-md px-2 py-2 text-sm hover:bg-primary-soft ${id === selected ? "bg-primary-soft font-semibold text-primary" : ""}`}>{label}</Link>)}
  </nav>;
}

export default function WorkspaceContextPanel({ workspace, onNavigate }) {
  const { workspaces } = useWorkspaces();
  const router = useRouter();
  const pathname = usePathname();
  const section = pathname.split("/")[3];
  const members = useSearchParams().get("section") === "members";
  const title = section === "settings" && members ? "Members" : workspaceNavigation.find((item) => item.path === section)?.label ?? "Workspace";
  const base = `/workspaces/${workspace.id}/${section}`;
  const identity = entityIdentity(workspace.id, workspace.name);

  return (
    <aside aria-label="Workspace context" className="h-full min-w-0 flex-1 overflow-y-auto border-r border-border bg-surface p-3 text-foreground sm:p-4">
      <h2 className="mb-3 px-2 text-[19px] font-bold leading-[1.3]">{title}</h2>
      <Dropdown label="Switch workspace" align="left" className="w-full rounded-[10px] border border-border bg-primary-soft/60 [&>button]:w-full"
        contentClassName="w-full" trigger={
          <span className="flex w-full min-w-0 items-center gap-2 text-foreground">
            <span style={identity.style} className="sth-entity-tile grid size-8 shrink-0 place-items-center rounded-md text-xs font-bold" aria-hidden="true">{identity.initials}</span>
            <span className="min-w-0 flex-1 truncate text-left text-sm font-bold">{workspace.name}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </span>}>
        {workspaces.map(({ workspace: option }) => (
          <DropdownItem key={option.id} icon={Folder} onClick={() => {
            router.push(`/workspaces/${encodeURIComponent(option.id)}/dashboard`);
            onNavigate?.();
          }}>{option.name}</DropdownItem>
        ))}
      </Dropdown>
      {["projects", "tasks"].includes(section) && <ProjectLinks workspaceId={workspace.id} section={section} onNavigate={onNavigate} />}
      {["assignments", "review"].includes(section) && <AcademicLinks workspaceId={workspace.id} section={section} onNavigate={onNavigate} />}
      {pathname === `/workspaces/${workspace.id}/channels` && (
        <ChannelLinks workspaceId={workspace.id} onNavigate={onNavigate} />
      )}
      {pathname === `/workspaces/${workspace.id}/resources` && (
        <ResourceLinks workspaceId={workspace.id} onNavigate={onNavigate} />
      )}
      {section === "dashboard" && <QueryNavigation label="Dashboard views" options={DASHBOARD_VIEWS} parameter="view" onNavigate={onNavigate} />}
      {section === "settings" && !members && (
        <ContextNavigation label="Workspace settings" active={members ? "members" : "general"} onNavigate={onNavigate}
          items={[{id:"general",label:"General",href:base},{id:"members",label:"Members",href:base+"?section=members"}]} />
      )}
      {section === "settings" && members && <QueryNavigation label="Member roles" options={MEMBER_VIEWS} parameter="role" onNavigate={onNavigate} />}
      {section === "notifications" && <QueryNavigation label="Notification status" options={NOTIFICATION_VIEWS} parameter="view" onNavigate={onNavigate} />}
    </aside>
  );
}
