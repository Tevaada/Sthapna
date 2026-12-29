"use client";

import { useSearchParams } from "next/navigation";
import { QueryNavigation } from "@/components/layout/ContextNavigation";
import { CALENDAR_VIEWS } from "@/constants/contextViews";
import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { ASSIGNMENT_CATEGORIES } from "@/features/tasks/utils/academicWorkflow";
import { isValidTaskDate } from "@/features/tasks/utils/taskValidation";
import { useSchedule } from "./ScheduleProvider";
import { calendarCategory, taskDestination } from "./scheduleModel";
import { addCalendarDays, calendarDays, calendarLabel, shiftMonth, weekdays } from "@/lib/calendarDates";
import { FilterPanel, ScheduleFilter, ScheduleState, WorkspaceFilter } from "./ScheduleControls";

const labels = Object.fromEntries(ASSIGNMENT_CATEGORIES);
const tones = { upcoming: "primary", overdue: "danger", pending: "info", revision: "warning", completed: "success" };
const dot = { upcoming: "bg-primary", overdue: "bg-danger", pending: "bg-info", revision: "bg-warning", completed: "bg-success" };
const dateLabel = { weekday: "long", day: "numeric", month: "long", year: "numeric" };

function EventLink({ event, compact = false }) {
  const { task, workspace, category, href } = event;
  return (
    <Link href={href} aria-label={compact ? `${task.title}, ${labels[category]}` : undefined} title={compact ? task.title : undefined}
      className={compact ? "relative z-10 hidden min-w-0 items-center gap-1 rounded bg-primary-soft px-1 py-1 text-xs hover:underline lg:flex" : "flex min-w-0 flex-wrap items-center gap-2 rounded-md border border-border px-3 py-2 hover:bg-primary-soft"}>
      <span className={`size-2 shrink-0 rounded-full ${dot[category]}`} aria-hidden="true" />
      {compact ? <span className="truncate">{task.title}</span> : (
        <>
          <span className="min-w-0 flex-1">
            <span className="block wrap-break-word text-sm font-semibold">{task.title}</span>
            <span className="block wrap-break-word text-xs text-muted">{workspace.name} · {task.projectName} · {calendarLabel(task.dueDate, { month: "short", day: "numeric" })}</span>
            <span className="block text-xs text-muted">Task status: {task.status}</span>
          </span>
          <Badge variant={tones[category]}>{labels[category]}</Badge>
        </>
      )}
    </Link>
  );
}

export default function DeadlineCalendar({ initialWorkspace = "all" }) {
  const { entries, workspaces, today, error, retry } = useSchedule();
  const [chosen, setChosen] = useState(null);
  const params = useSearchParams();
  const requestedView = params.get("view");
  const view = CALENDAR_VIEWS.some(([id]) => id === requestedView) ? requestedView : "month";
  const viewNavigation = (compact = false) => <QueryNavigation label="Calendar view" options={CALENDAR_VIEWS} parameter="view" compact={compact} />;
  const requestedWorkspace = params.get("workspace") ?? initialWorkspace;
  function setFilter(key, value) {
    const next = new URLSearchParams(window.location.search);
    next.set(key, value);
    window.history.pushState(null, "", `?${next}`);
  }
  const workspace = workspaces.some(({ workspace: item }) => item.id === requestedWorkspace)
    ? requestedWorkspace : "all";
  const requestedStatus = params.get("status");
  const status = ASSIGNMENT_CATEGORIES.some(([id]) => id === requestedStatus) ? requestedStatus : "all";
  const selected = chosen ?? today;
  const days = selected ? calendarDays(selected, view) : [];
  const events = (entries ?? []).filter(({ task, workspace: item }) =>
    isValidTaskDate(task.dueDate) && (workspace === "all" || item.id === workspace)
  ).map((entry) => ({
    ...entry, category: calendarCategory(entry, today), href: taskDestination(entry),
  })).filter((entry) => status === "all" || entry.category === status)
    .sort((a, b) => a.task.dueDate.localeCompare(b.task.dueDate) || a.task.title.localeCompare(b.task.title));

  const byDay = new Map();
  for (const event of events) {
    const key = event.task.dueDate;
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(event);
  }
  const selectedEvents = byDay.get(selected) ?? [];
  const upcoming = events.filter((event) => event.task.dueDate >= today && event.category !== "completed").slice(0, 5);
  const filters = (
    <>
      <WorkspaceFilter workspaces={workspaces} value={workspace} onChange={(value) => setFilter("workspace", value)} />
      <ScheduleFilter label="Status" value={status} onChange={(value) => setFilter("status", value)}
        options={[["all", "All statuses"], ...ASSIGNMENT_CATEGORIES]} />
    </>
  );
  function move(direction) {
    setChosen(view === "month" ? shiftMonth(selected, direction) : addCalendarDays(selected, direction * (view === "week" ? 7 : 30)));
  }

  return (
    <WorkspaceShell contextPanel={<FilterPanel><h2 className="text-[19px] font-bold">Calendar</h2>{viewNavigation()}{filters}</FilterPanel>}>
      <PageContainer>
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:hidden">{filters}</div>
          {error ? <ScheduleState error retry={retry}>Could not load calendar deadlines.</ScheduleState>
            : !entries || !selected ? <ScheduleState>Loading deadlines…</ScheduleState>
            : (
              <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(14rem,0.35fr)]">
                <Card className="min-w-0 space-y-3 p-2 sm:p-card">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setChosen(today)}>Today</Button>
                    <Button type="button" size="sm" variant="outline" aria-label={`Previous ${view === "agenda" ? "30 days" : view}`} onClick={() => move(-1)}><ChevronLeft size={16} /></Button>
                    <Button type="button" size="sm" variant="outline" aria-label={`Next ${view === "agenda" ? "30 days" : view}`} onClick={() => move(1)}><ChevronRight size={16} /></Button>
                    <h2 className="min-w-0 flex-1 text-base font-semibold" aria-live="polite">{view === "month"
                      ? calendarLabel(selected, { month: "long", year: "numeric" })
                      : `${calendarLabel(days[0], { month: "short", day: "numeric" })} – ${calendarLabel(days.at(-1), { month: "short", day: "numeric", year: "numeric" })}`}</h2>
                    <div className="lg:hidden">{viewNavigation(true)}</div>
                  </div>
                  {view === "agenda" ? (
                    <div className="space-y-3">
                      {days.filter((day) => byDay.has(day)).map((day) => (
                        <section key={day} className="space-y-2">
                          <h3 className="text-sm font-semibold">{calendarLabel(day, dateLabel)}</h3>
                          {byDay.get(day).map((event) => <EventLink key={event.task.id} event={event} />)}
                        </section>
                      ))}
                      {!days.some((day) => byDay.has(day)) && <p className="py-6 text-sm text-muted">No deadlines in this period.</p>}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-7 text-center text-xs font-medium text-muted">
                        {weekdays.map((day) => <span key={day}>{day}</span>)}
                      </div>
                      <div className="grid grid-cols-7 overflow-hidden rounded-md border-l border-t border-border">
                        {days.map((day) => {
                          const deadlines = byDay.get(day) ?? [];
                          return (
                            <div key={day} className={`relative min-h-11 min-w-0 border-b border-r border-border p-1 sm:min-h-18 ${day === selected ? "bg-primary-soft" : day.slice(0, 7) === selected.slice(0, 7) ? "" : "bg-neutral-soft text-muted"}`}>
                              <button type="button" aria-label={`${calendarLabel(day, dateLabel)}, ${deadlines.length} deadlines`}
                                aria-current={day === today ? "date" : undefined} aria-pressed={day === selected}
                                onClick={() => setChosen(day)} className="absolute inset-0 z-0 rounded-sm hover:ring-1 hover:ring-inset hover:ring-primary/60 focus-visible:outline-offset-[-2px]" />
                              <span aria-hidden="true" className={`pointer-events-none relative flex size-5 items-center justify-center text-xs font-medium ${day === today ? "rounded-full bg-primary text-white" : ""}`}>{Number(day.slice(-2))}</span>
                              <div className="pointer-events-none relative mt-1 flex flex-wrap gap-0.5 lg:hidden" aria-hidden="true">
                                {deadlines.slice(0, 3).map((event) => <span key={event.task.id} className={`size-1.5 rounded-full ${dot[event.category]}`} />)}
                              </div>
                              <div className="space-y-1">
                                {deadlines.slice(0, view === "month" ? 3 : 8).map((event) => <EventLink key={event.task.id} event={event} compact />)}
                              </div>
                              {deadlines.length > (view === "month" ? 3 : 8) && <span className="pointer-events-none relative hidden text-xs text-muted lg:block">+{deadlines.length - (view === "month" ? 3 : 8)} more</span>}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </Card>
                <div className="grid min-w-0 gap-3">
                  <Card className="min-w-0 space-y-2 p-card">
                    <h2 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays size={16} />{calendarLabel(selected, dateLabel)}</h2>
                    {selectedEvents.length ? selectedEvents.map((event) => <EventLink key={event.task.id} event={event} />) : <p className="text-sm text-muted">No deadlines on this date.</p>}
                  </Card>
                  <Card className="min-w-0 space-y-2 p-card">
                    <h2 className="text-sm font-semibold">Upcoming deadlines</h2>
                    {upcoming.length ? upcoming.map((event) => <EventLink key={event.task.id} event={event} />) : <p className="text-sm text-muted">No upcoming deadlines.</p>}
                  </Card>
                </div>
              </div>
            )}
        </div>
      </PageContainer>
    </WorkspaceShell>
  );
}
