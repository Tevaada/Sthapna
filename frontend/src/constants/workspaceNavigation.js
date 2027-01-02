import {
  LayoutDashboard,
  Folder,
  ListTodo,
  MessageSquare,
  ClipboardCheck,
  ClipboardList,
  Files,
  Settings,
} from "lucide-react";

export const workspaceNavigation = [
  {
    label: "Dashboard",
    path: "dashboard",
    available: true,
    icon: LayoutDashboard,
  },
  {
    label: "Projects",
    path: "projects",
    available: true,
    icon: Folder,
  },
  {
    label: "Tasks",
    path: "tasks",
    available: true,
    icon: ListTodo,
  },
  {
    label: "Channels",
    path: "channels",
    available: true,
    icon: MessageSquare,
  },
  {
    label: "Assignments",
    path: "assignments",
    icon: ClipboardList,
    available: true,
  },
  {
    label: "Reviews",
    path: "review",
    icon: ClipboardCheck,
    available: true,
  },
  {
    label: "Resources",
    path: "resources",
    available: true,
    icon: Files,
  },
  {
    label: "Settings",
    path: "settings",
    available: true,
    utility: true,
    icon: Settings,
  },
];
