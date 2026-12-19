import {
  Activity,
  CircleCheck,
  ClipboardList,
  FolderPlus,
  FolderPen,
  UserPlus,
} from "lucide-react";

import Card from "@/components/ui/Card";

const activityTypes = {
  task_completed: {
    icon: CircleCheck,
    className: "bg-success-soft text-success",
  },

  task_assigned: {
    icon: ClipboardList,
    className: "bg-primary-soft text-primary",
  },

  project_created: {
    icon: FolderPlus,
    className: "bg-primary-soft text-primary",
  },

  project_updated: {
    icon: FolderPen,
    className: "bg-info-soft text-info",
  },

  member_joined: {
    icon: UserPlus,
    className: "bg-success-soft text-success",
  },
};

function formatActivityDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Phnom_Penh",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function ActivityItem({ activity }) {
  const configuration = Object.hasOwn(activityTypes, activity.type)
    ? activityTypes[activity.type]
    : {
      icon: Activity,
      className: "bg-neutral-soft text-muted",
    };

  const Icon = configuration.icon;

  return (
    <li
      className="
        flex items-start gap-3 py-4
        first:pt-0 last:pb-0
      "
    >
      <div
        className={`
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-full
          ${configuration.className}
        `}
      >
        <Icon
          size={20}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="wrap-break-word text-sm font-semibold text-foreground">
          {activity.actorName}
        </p>

        <p className="mt-1 wrap-break-word text-sm text-muted">
          {activity.description}
        </p>

        <time
          dateTime={activity.createdAt}
          className="mt-2 block text-xs text-muted"
        >
          {formatActivityDate(activity.createdAt)}
        </time>
      </div>
    </li>
  );
}

export default function DashboardActivity({
  activities = [],
  isManager = false,
}) {
  return (
    <section
      aria-labelledby="dashboard-activity-title"
      className="mt-8 @lg:mt-section"
    >
      <div className="mb-4">
        <h2
          id="dashboard-activity-title"
          className="text-xl font-semibold text-foreground"
        >
          {isManager
            ? "Recent Activity"
            : "My Recent Activity"}
        </h2>

        <p className="mt-1 text-sm text-muted">
          {isManager
            ? "Latest updates across your workspace."
            : "Recent updates related to your work."}
        </p>
      </div>

      <Card className="p-4 sm:p-card">
        {activities.length === 0 ? (
          <div
            className="
              flex min-h-48 flex-col
              items-center justify-center
              text-center
            "
          >
            <div
              className="
                mb-4 flex h-12 w-12
                items-center justify-center
                rounded-lg bg-neutral-soft
                text-muted
              "
            >
              <Activity
                size={24}
                aria-hidden="true"
              />
            </div>

            <h3 className="font-semibold text-foreground">
              No recent activity
            </h3>

            <p className="mt-2 max-w-sm text-sm text-muted">
              {isManager
                ? "Workspace activity will appear here when available."
                : "Updates related to your work will appear here."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {activities.slice(0, 5).map((activity) => (
              <ActivityItem
                key={activity.id}
                activity={activity}
              />
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
