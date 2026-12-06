import {
  LayoutDashboard,
  Folder,
  ListTodo,
  MessageSquare,
  ClipboardCheck,
  Files,
  Bell,
  Settings,
} from "lucide-react";

export const workspaceNavigation = [
  {
    label: "Dashboard",
    path: "dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Projects",
    path: "projects",
    icon: Folder,
  },
  {
    label: "Tasks",
    path: "tasks",
    icon: ListTodo,
  },
  {
    label: "Channels",
    path: "channels",
    icon: MessageSquare,
  },
  {
    label: "Review",
    path: "review",
    icon: ClipboardCheck,
  },
  {
    label: "Resources",
    path: "resources",
    icon: Files,
  },
  {
    label: "Notifications",
    path: "notifications",
    icon: Bell,
  },
  {
    label: "Settings",
    path: "settings",
    icon: Settings,
  },
];