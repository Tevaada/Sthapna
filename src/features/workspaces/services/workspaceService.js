import { getPublicUsersByIds, requireAuthenticatedUser } from "@/features/auth/services/authService";

import {
  readWorkspaceData,
  saveWorkspaceData,
} from "./workspaceStorage";

import {
  canCreateWorkspace,
  canEditWorkspace,
  canDeleteWorkspace,
  canLeaveWorkspace,
  canAccessWorkspace,
  canManageMembers,
  canRemoveMember,
} from "../utils/workspacePermissions";

import {
  removeWorkspaceProjectAssignments,
  removeWorkspaceProjects,
} from "@/features/projects/utils/projectCleanup";

import {
  removeWorkspaceTasks,
  removeMemberTaskAssignments,
} from "@/features/tasks/utils/taskCleanup";

import {
  getProjectData,
  saveProjectData,
  withWorkspaceProjectWriteLock,
} from "@/features/projects/storage/projectStorage";

const REQUEST_DELAY = 800;

// Coordinate workspace and project storage changes.

function saveWorkspaceWithProjectCleanup(data, cleanup) {
  const previousProjects = getProjectData();
  const result = cleanup();

  try {
    saveWorkspaceData(data);
  } catch (error) {
    if (result.removedCount > 0) {
      try {
        saveProjectData(previousProjects);
      } catch {
        throw new Error(
          "Workspace changes could not be saved and project cleanup could not be restored. Please reload and contact support."
        );
      }
    }

    throw error;
  }
}

// Simulate API requests.

function delay(ms = REQUEST_DELAY) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// Validate authenticated user.

function requireUser(user) {
  requireAuthenticatedUser(user);
}

// Find a workspace.

function findWorkspace(data, workspaceId) {
  const workspace = data.workspaces.find(
    (item) => item.id === workspaceId
  );

  if (!workspace) {
    throw new Error("Workspace not found.");
  }

  return workspace;
}

// Find a user's workspace membership.

function findMembership(data, workspaceId, userId) {
  return data.memberships.find(
    (membership) =>
      membership.workspaceId === workspaceId &&
      membership.userId === userId
  );
}

// Calculate workspace member count.

function getWorkspaceDetails(
  workspace,
  memberships,
  currentMembership
) {
  const { inviteCode, ...workspaceDetails } =
    workspace;

  return {
    ...workspaceDetails,

    ...(currentMembership?.role === "owner"
      ? { inviteCode }
      : {}),

    members: memberships.filter(
      (membership) =>
        membership.workspaceId === workspace.id
    ).length,
  };
}

// Validate workspace information.

function validateWorkspaceData(workspaceData) {
  const name = (workspaceData.name ?? "").trim();

  const description = (
    workspaceData.description ?? ""
  ).trim();

  if (name.length < 3) {
    throw new Error(
      "Workspace name must contain at least 3 characters."
    );
  }

  if (name.length > 60) {
    throw new Error(
      "Workspace name cannot exceed 60 characters."
    );
  }

  if (description.length > 300) {
    throw new Error(
      "Description cannot exceed 300 characters."
    );
  }

  return {
    name,
    description,
  };
}

// Generate a unique invitation code.

function generateInviteCode(workspaces) {
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  let code;

  do {
    const bytes = crypto.getRandomValues(
      new Uint8Array(8)
    );

    code = Array.from(bytes)
      .map(
        (byte) =>
          characters[byte % characters.length]
      )
      .join("");
  } while (
    workspaces.some(
      (workspace) => workspace.inviteCode === code
    )
  );

  return code;
}

// Get all workspaces belonging to a user.

export async function getUserWorkspaces(user) {
  requireUser(user);

  await delay();

  return getUserWorkspacesSnapshot(user);
}

// Read current authorization synchronously
// when storage changes in another tab.

export function getUserWorkspacesSnapshot(user) {
  requireUser(user);

  const data = readWorkspaceData();

  return data.workspaces.flatMap((workspace) => {
    const membership = findMembership(
      data,
      workspace.id,
      user.id
    );

    if (!canAccessWorkspace(membership)) {
      return [];
    }

    return [
      {
        workspace: getWorkspaceDetails(
          workspace,
          data.memberships,
          membership
        ),

        membership: { ...membership },
      },
    ];
  });
}

// Get an individual workspace.

export async function getWorkspace(workspaceId, user) {
  requireUser(user);

  await delay();
  requireUser(user);

  const data = readWorkspaceData();

  const workspace = findWorkspace(
    data,
    workspaceId
  );

  const membership = findMembership(
    data,
    workspaceId,
    user.id
  );

  if (!canAccessWorkspace(membership)) {
    throw new Error(
      "You do not have access to this workspace."
    );
  }

  return {
    workspace: getWorkspaceDetails(
      workspace,
      data.memberships,
      membership
    ),

    membership: { ...membership },
  };
}

// Create workspace.

export async function createWorkspace(
  workspaceData,
  user
) {
  requireUser(user);

  await delay();

  return withWorkspaceProjectWriteLock(() => {
    requireUser(user);

    if (!canCreateWorkspace(user)) {
      throw new Error(
        "Only teachers can create workspaces."
      );
    }

    const { name, description } =
      validateWorkspaceData(workspaceData);

    const data = readWorkspaceData();

    const timestamp = new Date().toISOString();

    const workspace = {
      id: crypto.randomUUID(),
      name,
      description,
      ownerId: user.id,
      inviteCode: generateInviteCode(data.workspaces),
      totalProjects: 0,
      activeTasks: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const membership = {
      id: crypto.randomUUID(),
      workspaceId: workspace.id,
      userId: user.id,
      role: "owner",
      joinedAt: timestamp,
    };

    data.workspaces.push(workspace);
    data.memberships.push(membership);

    saveWorkspaceData(data);

    return {
      workspace: getWorkspaceDetails(
        workspace,
        data.memberships,
        membership
      ),

      membership,
    };
  });
}

// Join workspace.

export async function joinWorkspace(inviteCode, user) {
  requireUser(user);

  await delay();

  return withWorkspaceProjectWriteLock(() => {
    requireUser(user);

    const code = (inviteCode ?? "")
      .trim()
      .toUpperCase();

    if (!code) {
      throw new Error(
        "Please enter an invitation code."
      );
    }

    const data = readWorkspaceData();

    const workspace = data.workspaces.find(
      (item) => item.inviteCode === code
    );

    if (!workspace) {
      throw new Error("Invalid invitation code.");
    }

    const existingMembership = findMembership(
      data,
      workspace.id,
      user.id
    );

    if (existingMembership) {
      throw new Error(
        "You are already a member of this workspace."
      );
    }

    const membership = {
      id: crypto.randomUUID(),
      workspaceId: workspace.id,
      userId: user.id,
      role: "member",
      joinedAt: new Date().toISOString(),
    };

    data.memberships.push(membership);

    // Remove obsolete task and project assignments before joining.

    removeMemberTaskAssignments({
      workspaceId: workspace.id,
      userId: user.id,
      actorId: user.id,
    });
    saveWorkspaceWithProjectCleanup(data, () =>
      removeWorkspaceProjectAssignments(
        workspace.id,
        user.id
      )
    );

    return {
      workspace: getWorkspaceDetails(
        workspace,
        data.memberships,
        membership
      ),

      membership,
    };
  });
}

// Update workspace.

export async function updateWorkspace(
  workspaceId,
  workspaceData,
  user
) {
  requireUser(user);

  await delay();

  return withWorkspaceProjectWriteLock(() => {
    requireUser(user);

    const data = readWorkspaceData();

    const workspace = findWorkspace(
      data,
      workspaceId
    );

    const membership = findMembership(
      data,
      workspaceId,
      user.id
    );

    if (!canEditWorkspace(membership)) {
      throw new Error(
        "Only the workspace owner can edit this workspace."
      );
    }

    const { name, description } =
      validateWorkspaceData(workspaceData);

    const updatedWorkspace = {
      ...workspace,
      name,
      description,
      updatedAt: new Date().toISOString(),
    };

    data.workspaces = data.workspaces.map(
      (item) =>
        item.id === workspaceId
          ? updatedWorkspace
          : item
    );

    saveWorkspaceData(data);

    return {
      workspace: getWorkspaceDetails(
        updatedWorkspace,
        data.memberships,
        membership
      ),

      membership: { ...membership },
    };
  });
}

// Leave workspace.

export async function leaveWorkspace(
  workspaceId,
  user
) {
  requireUser(user);

  await delay();

  return withWorkspaceProjectWriteLock(() => {
    requireUser(user);

    const data = readWorkspaceData();

    findWorkspace(data, workspaceId);

    const membership = findMembership(
      data,
      workspaceId,
      user.id
    );

    if (!membership) {
      throw new Error(
        "You are not a member of this workspace."
      );
    }

    if (!canLeaveWorkspace(membership)) {
      throw new Error(
        "Workspace owners cannot leave their own workspace."
      );
    }

    // Remove the workspace membership.

    data.memberships = data.memberships.filter(
      (item) => item.id !== membership.id
    );

    // Remove the departing user's task and project assignments.

    removeMemberTaskAssignments({
      workspaceId,
      userId: user.id,
      actorId: user.id,
    });
    saveWorkspaceWithProjectCleanup(data, () =>
      removeWorkspaceProjectAssignments(
        workspaceId,
        user.id
      )
    );

    return {
      success: true,
      workspaceId,
    };
  });
}

// Delete workspace.

export async function deleteWorkspace(
  workspaceId,
  user
) {
  requireUser(user);

  await delay();

  return withWorkspaceProjectWriteLock(() => {
    requireUser(user);

    const data = readWorkspaceData();

    findWorkspace(data, workspaceId);

    const membership = findMembership(
      data,
      workspaceId,
      user.id
    );

    if (!canDeleteWorkspace(membership)) {
      throw new Error(
        "Only the workspace owner can delete this workspace."
      );
    }

    // Remove the workspace.

    data.workspaces = data.workspaces.filter(
      (workspace) => workspace.id !== workspaceId
    );

    // Remove all associated workspace memberships.

    data.memberships = data.memberships.filter(
      (item) => item.workspaceId !== workspaceId
    );

    // Remove all associated tasks, projects, and assignments.

    removeWorkspaceTasks(workspaceId);
    saveWorkspaceWithProjectCleanup(data, () =>
      removeWorkspaceProjects(workspaceId)
    );

    return {
      success: true,
      workspaceId,
    };
  });
}

// Get workspace memberships with public user profiles.

export async function getWorkspaceMembers(
  workspaceId,
  user
) {
  requireUser(user);

  await delay();
  requireUser(user);

  const data = readWorkspaceData();

  findWorkspace(data, workspaceId);

  // Check the current user's membership.

  const membership = findMembership(
    data,
    workspaceId,
    user.id
  );

  if (!canAccessWorkspace(membership)) {
    throw new Error(
      "You do not have access to this workspace."
    );
  }

  // Retrieve memberships for this workspace.

  const memberships = data.memberships.filter(
    (item) => item.workspaceId === workspaceId
  );

  // Retrieve public user profiles.

  const userIds = memberships.map(
    (item) => item.userId
  );

  const users = getPublicUsersByIds(userIds);

  // Create a lookup map for user profiles.

  const usersById = new Map(
    users.map((item) => [item.id, item])
  );

  // Combine membership and user information.

  const members = memberships.map((item) => ({
    ...item,

    user: usersById.get(item.userId) ?? null,
  }));

  // Display the workspace owner first.

  return members.sort((first, second) => {
    if (first.role === second.role) {
      return 0;
    }

    return first.role === "owner" ? -1 : 1;
  });
}

// Remove a member from a workspace.

export async function removeWorkspaceMember(
  workspaceId,
  membershipId,
  user
) {
  requireUser(user);

  await delay();

  return withWorkspaceProjectWriteLock(() => {
    requireUser(user);

    const data = readWorkspaceData();

    findWorkspace(data, workspaceId);

    // Find the current user's membership.

    const currentMembership = findMembership(
      data,
      workspaceId,
      user.id
    );

    // Verify management permission.

    if (!canManageMembers(currentMembership)) {
      throw new Error(
        "Only the workspace owner can remove members."
      );
    }

    // Find the target membership.

    const targetMembership = data.memberships.find(
      (item) =>
        item.id === membershipId &&
        item.workspaceId === workspaceId
    );

    if (!targetMembership) {
      throw new Error(
        "Workspace member not found."
      );
    }

    // Verify removal permission.

    if (
      !canRemoveMember(
        currentMembership,
        targetMembership
      )
    ) {
      throw new Error(
        "This member cannot be removed from the workspace."
      );
    }

    // Remove the workspace membership.

    data.memberships = data.memberships.filter(
      (item) =>
        !(
          item.id === membershipId &&
          item.workspaceId === workspaceId
        )
    );

    // Remove the target user's task and project assignments
    // and persist the updated workspace data.

    removeMemberTaskAssignments({
      workspaceId,
      userId: targetMembership.userId,
      actorId: user.id,
    });
    saveWorkspaceWithProjectCleanup(data, () =>
      removeWorkspaceProjectAssignments(
        workspaceId,
        targetMembership.userId
      )
    );

    return {
      success: true,
      workspaceId,
      membershipId,
      removedUserId: targetMembership.userId,

      memberCount: data.memberships.filter(
        (item) => item.workspaceId === workspaceId
      ).length,
    };
  });
}
