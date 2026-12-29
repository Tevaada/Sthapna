import DashboardWorkSummary from "./DashboardWorkSummary";
import DashboardProjects from "./DashboardProjects";
import DashboardDeadlines from "./DashboardDeadlines";
import DashboardActivity from "./DashboardActivity";

export default function TeacherDashboard({ dashboard, deadlineToday }) {
  return (
    <div className="space-y-section">
      <DashboardWorkSummary dashboard={dashboard} deadlineToday={deadlineToday} />

      <div className="grid min-w-0 items-start gap-5 @min-[880px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <DashboardProjects workspaceId={dashboard.workspaceId} projects={dashboard.projects} summary={dashboard.projectSummary} isManager />
        <DashboardDeadlines workspaceId={dashboard.workspaceId} tasks={dashboard.tasks} projects={dashboard.projects} deadlineToday={deadlineToday} isManager />
      </div>

      <DashboardActivity activities={dashboard.activities} isManager />
    </div>
  );
}
