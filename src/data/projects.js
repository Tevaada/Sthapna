export const projects = [
  {
    id: "p1",
    workspaceId: "1",
    name: "Sthapna Platform",
    description: "Student collaboration platform",
    status: "In Progress",
    progress: 65,
    members: [
      {
        id: "u1",
        name: "John Doe",
      },
      {
        id: "u2",
        name: "Sok Kim",
      },
      {
        id: "u3",
        name: "Mia Lee",
      },
    ],
  },

  {
    id: "p2",
    workspaceId: "1",
    name: "Database System",
    description: "Design a database system",
    status: "Pending",
    progress: 0,
    members: [
      {
        id: "u1",
        name: "John Doe",
      },
      {
        id: "u2",
        name: "Sok Kim",
      },
    ],
  },

  {
    id: "p3",
    workspaceId: "2",
    name: "Mobile Application",
    description: "Develop a mobile application",
    status: "In Progress",
    progress: 40,
    members: [
      {
        id: "u4",
        name: "Sam Ray",
      },
      {
        id: "u5",
        name: "Kim Tan",
      },
    ],
  },
];

export function getProjectsByWorkspaceId(workspaceId) {
  return projects.filter(
    (project) => project.workspaceId === workspaceId
  );
}