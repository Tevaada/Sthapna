import {
  LayoutDashboard,
  Folder,
  ListTodo,
  MessageSquare,
  ClipboardCheck,
  Files,
  Bell,
  Settings
} from "lucide-react";

export const workspaceNavigation = [
  {
    name: "Dashboard",
    path: "dashboard",
    icon: LayoutDashboard
  },
  {
    name: "Projects",
    path: "projects",
    icon: Folder
  },
  {
    name: "Tasks",
    path: "tasks",
    icon: ListTodo
  },
  {
    name: "Channels",
    path: "channels",
    icon: MessageSquare
  },
  {
    name: "Review",
    path: "review",
    icon: ClipboardCheck
  },
  {
    name: "Resources",
    path: "resources",
    icon: Files
  },
  {
    name: "Notifications",
    path: "notifications",
    icon: Bell
  },
  {
    name: "Settings",
    path: "settings",
    icon: Settings
  }
];