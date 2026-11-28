export const projects = [
  {
    id: "p1",
    workspaceId: "1",
    name: "Sthapna Platform",
    description: "Student collaboration platform",
    status: "In Progress"
  },
  {
    id: "p2",
    workspaceId: "1",
    name: "Database System",
    description: "Design a database system",
    status: "Pending"
  },
  {
    id: "p3",
    workspaceId: "2",
    name: "Mobile Application",
    description: "Develop a mobile application",
    status: "In Progress"
  }
];

export function getProjectsByWorkspaceId(workspaceId) {
  return projects.filter(
    project => project.workspaceId === workspaceId
  );
}