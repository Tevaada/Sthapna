import Link from "next/link";
import DashboardWorkSummary from "./DashboardWorkSummary";
import DashboardProjects from "./DashboardProjects";
import DashboardDeadlines from "./DashboardDeadlines";
import DashboardActivity from "./DashboardActivity";
import DashboardTasks from "./DashboardTasks";

export default function DashboardView({ dashboard, deadlineToday, view = "overview" }) {
  const { workspaceId, tasks, projects, activities, projectSummary, taskSummary, isManager } = dashboard;
  const deadlines = <DashboardDeadlines workspaceId={workspaceId} tasks={tasks} projects={projects}
    deadlineToday={deadlineToday} isManager={isManager} limit={view === "deadlines" ? tasks.length : 3} />;
  if (view === "projects") return <DashboardProjects workspaceId={workspaceId} projects={projects} summary={projectSummary} isManager={isManager} />;
  if (view === "activity") return <DashboardActivity activities={activities} isManager={isManager} />;
  if (view === "deadlines") return deadlines;
  if (view === "tasks") return (
    <div className="space-y-4">
      <DashboardTasks workspaceId={workspaceId} summary={taskSummary} tasks={tasks} deadlineToday={deadlineToday} isManager={isManager} />
      {tasks.length > 0 && <section className="space-y-2" aria-label="Task previews">
        <h2 className="font-semibold">Task previews</h2>
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {tasks.slice(0, 5).map((task) => <li key={task.id}>
            <Link href={`/workspaces/${workspaceId}/tasks?task=${encodeURIComponent(task.id)}`}
              className="flex flex-wrap justify-between gap-2 px-3 py-2 text-sm hover:bg-primary-soft">
              <span className="min-w-0 wrap-break-word">{task.title}</span>
              <span className="text-muted">{task.status}</span>
            </Link>
          </li>)}
        </ul>
      </section>}
    </div>
  );
  return <div className="space-y-5"><DashboardWorkSummary dashboard={dashboard} deadlineToday={deadlineToday} />{deadlines}</div>;
}
