export const workspaces = [
  {
    id: "1",
    name: "ITE Student Team",
    description: "University project collaboration",
    members: 6,
    totalProjects: 3,
    activeTasks: 12
  },
  {
    id: "2",
    name: "Software Development",
    description: "Software engineering projects",
    members: 4,
    totalProjects: 2,
    activeTasks: 8
  }
];

export function getWorkspaceById(id) {
  return workspaces.find(
    workspace => workspace.id === id
  );
}