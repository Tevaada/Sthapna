import {
  Folder,
  ListTodo,
  Users,
  CircleCheck,
  ClipboardList,
} from "lucide-react";

import StatCard from "@/components/ui/StatCard";

export default function DashboardStats({
  statistics,
  isManager = false,
}) {
  const teacherItems = [
    {
      title: "Total Projects",
      value: statistics.totalProjects,
      icon: Folder,
      description: "Projects in this workspace",
    },
    {
      title: "Active Tasks",
      value: statistics.activeTasks,
      icon: ListTodo,
      description: "Tasks currently active",
    },
    {
      title: "Team Members",
      value: statistics.teamMembers,
      icon: Users,
      description: "Workspace members",
    },
    {
      title: "Completed Projects",
      value: statistics.completedProjects,
      icon: CircleCheck,
      description: "Successfully completed",
    },
  ];

  const studentItems = [
    {
      title: "My Projects",
      value: statistics.totalProjects,
      icon: Folder,
      description: "Projects related to my tasks",
    },
    {
      title: "My Active Tasks",
      value: statistics.activeTasks,
      icon: ListTodo,
      description: "Tasks I need to complete",
    },
    {
      title: "Completed Tasks",
      value: statistics.completedTasks,
      icon: CircleCheck,
      description: "My completed tasks",
    },
    {
      title: "Total Assigned Tasks",
      value: statistics.totalTasks,
      icon: ClipboardList,
      description: "All tasks assigned to me",
    },
  ];

  const items = isManager
    ? teacherItems
    : studentItems;

  return (
    <section
      aria-label="Dashboard statistics"
      className="
        grid grid-cols-1 gap-4
        @lg:grid-cols-2
        @5xl:grid-cols-4
      "
    >
      {items.map((item) => (
        <StatCard
          key={item.title}
          title={item.title}
          value={item.value}
          icon={item.icon}
          description={item.description}
          centerValue
        />
      ))}
    </section>
  );
}