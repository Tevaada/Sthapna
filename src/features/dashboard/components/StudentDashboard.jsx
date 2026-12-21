import DashboardStats from "./DashboardStats";
import DashboardProjects from "./DashboardProjects";
import DashboardTasks from "./DashboardTasks";
import DashboardActivity from "./DashboardActivity";
import DashboardDeadlines from "./DashboardDeadlines";
import DashboardQuickActions from "./DashboardQuickActions";

export default function StudentDashboard({
  dashboard,
  deadlineToday,
}) {
  return (
    <>
      {/* Personal Statistics */}

      <DashboardStats
        statistics={dashboard.statistics}
      />

      {/* Personal Shortcuts */}

      <DashboardQuickActions
        workspaceId={dashboard.workspaceId}
      />

      {/* Personal Task Overview */}

      <DashboardTasks
        workspaceId={dashboard.workspaceId}
        summary={dashboard.taskSummary}
        tasks={dashboard.tasks}
        deadlineToday={deadlineToday}
      />

      {/* Deadlines and Recent Activity */}

      <div
        className="
          mt-8 grid grid-cols-1 gap-6
          @lg:mt-section
          @4xl:grid-cols-2
          items-start
        "
      >
        <DashboardDeadlines
          workspaceId={dashboard.workspaceId}
          tasks={dashboard.tasks}
          deadlineToday={deadlineToday}
          projects={dashboard.projects}
        />

        <div className="min-w-0 [&>section]:mt-0">
          <DashboardActivity
            activities={dashboard.activities}
          />
        </div>
      </div>

      {/* Assigned Projects */}

      <DashboardProjects
        workspaceId={dashboard.workspaceId}
        projects={dashboard.projects}
        summary={dashboard.projectSummary}
      />
    </>
  );
}
