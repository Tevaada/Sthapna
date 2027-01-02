
import { mockWorkspaces } from "@/features/workspaces/data/mockWorkspaces";

import { mockWorkspaceMembers } from "@/features/workspaces/data/mockWorkspaceMembers";

export const workspaces = mockWorkspaces.map(
  (workspace) => ({
    ...workspace,

    members: mockWorkspaceMembers.filter(
      (member) => member.workspaceId === workspace.id
    ).length,
  })
);

export function getWorkspaceById(id) {
  return workspaces.find(
    (workspace) => workspace.id === id
  );
}
