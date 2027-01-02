import { PROJECT_STATUS } from "../constants/projectConstants";

export const mockProjects = [
  {
    id: "p1",
    workspaceId: "1",
    name: "Sthapna Platform",
    description: "Student collaboration platform",
    status: PROJECT_STATUS.IN_PROGRESS,
    progress: 65,
    createdBy: "user-002",
    startDate: "2026-12-01",
    dueDate: null,
    createdAt: "2026-12-01T08:00:00+07:00",
    updatedAt: "2026-12-01T08:00:00+07:00",
  },
  {
    id: "p2",
    workspaceId: "1",
    name: "Database System",
    description: "Design a database system",
    status: PROJECT_STATUS.PENDING,
    progress: 0,
    createdBy: "user-002",
    startDate: null,
    dueDate: null,
    createdAt: "2026-12-01T09:00:00+07:00",
    updatedAt: "2026-12-01T09:00:00+07:00",
  },
  {
    id: "p3",
    workspaceId: "2",
    name: "Mobile Application",
    description: "Develop a mobile application",
    status: PROJECT_STATUS.IN_PROGRESS,
    progress: 40,
    createdBy: "user-002",
    startDate: "2026-12-05",
    dueDate: null,
    createdAt: "2026-12-05T08:00:00+07:00",
    updatedAt: "2026-12-05T08:00:00+07:00",
  },
];

export const mockProjectMembers = [
  {
    id: "project-member-001",
    projectId: "p1",
    userId: "user-001",
    assignedBy: "user-002",
    assignedAt: "2026-12-02T09:00:00+07:00",
  },
];