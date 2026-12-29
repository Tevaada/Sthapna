"use client";

import { useSearchParams } from "next/navigation";
import { QueryNavigation } from "@/components/layout/ContextNavigation";
import { NOTIFICATION_VIEWS } from "@/constants/contextViews";
import { useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageContainer from "@/components/layout/PageContainer";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import { formatTaskDate } from "@/features/tasks/utils/taskFormatting";
import { useSchedule } from "./ScheduleProvider";
import { FilterPanel, ScheduleState, WorkspaceFilter } from "./ScheduleControls";

export default function NotificationInbox({ workspaceId, initialWorkspace = "all" }) {
  const { notifications, error, readError, markRead, retry, workspaces } = useSchedule();
  const params = useSearchParams();
  const requestedWorkspace = params.get("workspace") ?? workspaceId ?? initialWorkspace;
  function setWorkspace(id) {
    const next = new URLSearchParams(window.location.search);
    next.set("workspace", id);
    window.history.pushState(null, "", `?${next}`);
  }
  const workspace = workspaces.some(({ workspace: item }) => item.id === requestedWorkspace)
    ? requestedWorkspace : "all";
  const unreadOnly = params.get("view") === "unread";
  const [busy, setBusy] = useState(false);
  const [writeError, setWriteError] = useState("");
  const inFlight = useRef(false);
  const scoped = notifications?.filter((item) => workspace === "all" || item.workspace.id === workspace);
  const unread = scoped?.filter((item) => !item.read);
  const visible = unreadOnly ? unread : scoped;
  const failed = error || readError;

  async function read(ids) {
    if (inFlight.current || !ids.length) return;
    inFlight.current = true;
    setBusy(true);
    setWriteError("");
    try {
      await markRead(ids);
    } catch {
      setWriteError("Could not confirm the read change. Try again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const filters = <WorkspaceFilter workspaces={workspaces} value={workspace} onChange={setWorkspace} />;
  const statusFilters = (compact = false) => <QueryNavigation label="Notification status" options={NOTIFICATION_VIEWS.map(([id, label]) => [id, id === "unread" && unread ? `${label} (${unread.length})` : label])} parameter="view" compact={compact} />;
  const content = (
    <PageContainer>
      <div className="space-y-3">
        <div className={workspaceId ? "" : "lg:hidden"}>{filters}</div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="lg:hidden">{statusFilters(true)}</div>
          <Button type="button" size="sm" variant="outline" disabled={busy || !unread?.length} onClick={() => void read(unread.map(({ id }) => id))}>
            Mark all as read
          </Button>
        </div>
        {writeError && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm text-danger">{writeError}</p>}
        {failed ? <ScheduleState error retry={retry}>Could not load notifications.</ScheduleState>
          : !visible ? <ScheduleState>Loading notifications…</ScheduleState>
          : !visible.length ? <ScheduleState>{unreadOnly ? "No unread notifications." : "No notifications."}</ScheduleState>
          : (
            <Card>
              <ul className="divide-y divide-border">
                {visible.map((item) => (
                  <li key={item.id} className={`relative flex min-w-0 items-center gap-1 rounded-md p-3 hover:bg-primary-soft ${item.read ? "" : "bg-primary-soft/50"}`}>
                    <Link href={item.href} onClick={() => { if (!item.read) void read([item.id]); }} className="flex min-w-0 flex-1 items-start gap-3 rounded-md after:absolute after:inset-0">
                      <span className="relative grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
                        <Bell size={17} aria-hidden="true" />
                        {!item.read && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-primary" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 space-y-1">
                        <span className="block wrap-break-word text-sm font-semibold">{item.title}<span className="sr-only">{item.read ? "" : ", unread"}</span></span>
                        <span className="block wrap-break-word text-sm">{item.taskTitle}</span>
                        <span className="block wrap-break-word text-xs text-muted">{item.workspace.name}{item.projectName ? ` · ${item.projectName}` : ""}</span>
                        <time className="block text-xs text-muted" dateTime={item.at}>{item.dateOnly ? `Due ${formatTaskDate(item.at)}` : new Date(item.at).toLocaleString()}</time>
                      </span>
                    </Link>
                    {!item.read && <Button type="button" size="sm" variant="outline" className="relative z-10 shrink-0" disabled={busy} aria-label={`Mark ${item.title} as read`} onClick={() => void read([item.id])}><Check size={16} /></Button>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
      </div>
    </PageContainer>
  );
  return workspaceId ? content : <WorkspaceShell contextPanel={<FilterPanel><h2 className="text-[19px] font-bold">Notifications</h2>{statusFilters()}{filters}</FilterPanel>}>{content}</WorkspaceShell>;
}
