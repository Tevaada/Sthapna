import Link from "next/link";

import {
  FolderKanban,
  ListTodo,
  ClipboardCheck,
  Users,
  MessageSquare,
  BookOpen,
  ArrowRight,
} from "lucide-react";

import Card from "@/components/ui/Card";

function QuickActionItem({
  title,
  description,
  icon: Icon,
  href,
}) {
  return (
    <Link
      href={href}
      className="
        group flex min-w-0 items-center gap-3
        rounded-lg border border-border p-4
        transition-colors duration-200
        hover:border-primary hover:bg-primary-soft
      "
    >
      <div
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-lg bg-primary-soft
          text-primary
        "
      >
        <Icon
          size={20}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="wrap-break-word text-sm font-semibold text-foreground">
          {title}
        </h3>

        <p className="mt-1 text-xs text-muted">
          {description}
        </p>
      </div>

      <ArrowRight
        size={16}
        aria-hidden="true"
        className="
          shrink-0 text-muted
          transition-transform
          group-hover:translate-x-1
          group-hover:text-primary
        "
      />
    </Link>
  );
}

export default function DashboardQuickActions({
  workspaceId,
  isManager = false,
}) {
  const baseUrl = `/workspaces/${workspaceId}`;

  const teacherActions = [
    {
      title: "Manage Projects",
      description: "Create and organize projects",
      icon: FolderKanban,
      href: `${baseUrl}/projects`,
    },
    {
      title: "Manage Tasks",
      description: "Organize workspace tasks",
      icon: ListTodo,
      href: `${baseUrl}/tasks`,
    },
    {
      title: "Review Submissions",
      description: "Review student work",
      icon: ClipboardCheck,
      href: `${baseUrl}/review`,
    },
    {
      title: "Manage Members",
      description: "Manage your workspace team",
      icon: Users,
      href: `${baseUrl}/settings`,
    },
  ];

  const studentActions = [
    {
      title: "My Tasks",
      description: "View your task responsibilities",
      icon: ListTodo,
      href: `${baseUrl}/tasks`,
    },
    {
      title: "My Projects",
      description: "Explore your project workspace",
      icon: FolderKanban,
      href: `${baseUrl}/projects`,
    },
    {
      title: "Team Channels",
      description: "Communicate with your team",
      icon: MessageSquare,
      href: `${baseUrl}/channels`,
    },
    {
      title: "Resources",
      description: "Access learning materials",
      icon: BookOpen,
      href: `${baseUrl}/resources`,
    },
  ];

  const actions = isManager
    ? teacherActions
    : studentActions;

  return (
    <section
      aria-labelledby="quick-actions-title"
      className="mt-8 @lg:mt-section"
    >
      <div className="mb-4">
        <h2
          id="quick-actions-title"
          className="text-xl font-semibold text-foreground"
        >
          Quick Actions
        </h2>

        <p className="mt-1 text-sm text-muted">
          Quickly access important workspace features.
        </p>
      </div>

      <Card className="p-4 sm:p-card">
        <div
          className="
            grid grid-cols-1 gap-3
            @2xl:grid-cols-2
          "
        >
          {actions.map((action) => (
            <QuickActionItem
              key={action.title}
              title={action.title}
              description={action.description}
              icon={action.icon}
              href={action.href}
            />
          ))}
        </div>
      </Card>
    </section>
  );
}