import DashboardStats from "./DashboardStats";
import DashboardProjects from "./DashboardProjects";
import DashboardTasks from "./DashboardTasks";
import DashboardActivity from "./DashboardActivity";
import DashboardDeadlines from "./DashboardDeadlines";
import DashboardQuickActions from "./DashboardQuickActions";

export default function TeacherDashboard({
  dashboard,
  deadlineToday,
}) {
  return (
    <>
      {/* Workspace Statistics */}

      <DashboardStats
        statistics={dashboard.statistics}
        isManager
      />

      {/* Management Shortcuts */}

      <DashboardQuickActions
        workspaceId={dashboard.workspaceId}
        isManager
      />

      {/* Project Overview */}

      <DashboardProjects
        workspaceId={dashboard.workspaceId}
        projects={dashboard.projects}
        summary={dashboard.projectSummary}
        isManager
      />

      {/* Task Overview */}

      <DashboardTasks
        workspaceId={dashboard.workspaceId}
        summary={dashboard.taskSummary}
        tasks={dashboard.tasks}
        deadlineToday={deadlineToday}
        isManager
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
          isManager
        />

        <div className="min-w-0 [&>section]:mt-0">
          <DashboardActivity
            activities={dashboard.activities}
            isManager
          />
        </div>
      </div>
    </>
  );
}
