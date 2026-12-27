import {
  getProjectData,
  initializeProjectStorageIfNeeded,
  saveProjectData,
  withWorkspaceProjectWriteLock,
} from "../storage/projectStorage";

import {
  isValidWorkspaceMembership,
  canManageProjectMembers,
} from "../utils/projectPermissions";

import {
  readWorkspaceData,
} from "@/features/workspaces/services/workspaceStorage";

import {
  getPublicUsersByIds,
  requireAuthenticatedUser,
} from "@/features/auth/services/authService";

import {
  removeMemberTaskAssignments,
} from "@/features/tasks/utils/taskCleanup";

const REQUEST_DELAY = 800;

// Simulate an asynchronous API request.

function simulateRequest(options = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (options.shouldFail) {
        reject(
          new Error(
            "Unable to complete the request. Please try again."
          )
        );

        return;
      }

      resolve();
    }, REQUEST_DELAY);
  });
}

// Verify project management access.

function requireProjectManagementAccess(
  user,
  workspaceId,
  projectId
) {
  requireAuthenticatedUser(user);

  const workspaceData = readWorkspaceData();

  const workspace = workspaceData.workspaces.find(
    (item) => item.id === workspaceId
  );

  if (!workspace) {
    throw new Error(
      "Workspace not found."
    );
  }

  const membership =
    workspaceData.memberships.find(
      (item) =>
        item.workspaceId === workspaceId &&
        item.userId === user.id
    );

  if (
    !isValidWorkspaceMembership(
      user,
      membership,
      workspaceId
    )
  ) {
    throw new Error(
      "You do not have access to this workspace."
    );
  }

  const projectData = getProjectData({ persistInitialData: false });

  const project = projectData.projects.find(
    (item) =>
      item.id === projectId &&
      item.workspaceId === workspaceId
  );

  if (!project) {
    throw new Error(
      "Project not found."
    );
  }

  if (
    workspace.ownerId !== user.id ||
    !canManageProjectMembers(
      user,
      membership,
      project
    )
  ) {
    throw new Error(
      "You do not have permission to manage project members."
    );
  }

  return {
    workspace,
    membership,
    workspaceData,
    projectData,
    project,
  };
}

// Retrieve assigned and available project members.

function buildMemberCollection(
  workspaceData,
  projectData,
  workspaceId,
  projectId
) {
  const workspaceMembers =
    workspaceData.memberships.filter(
      (membership) =>
        membership.workspaceId === workspaceId &&
        membership.role === "member"
    );

  const userIds = workspaceMembers.map(
    (membership) => membership.userId
  );

  const users = getPublicUsersByIds(userIds);

  const usersById = new Map(
    users.map((user) => [user.id, user])
  );

  const assignments =
    projectData.projectMembers.filter(
      (membership) =>
        membership.projectId === projectId
    );

  const assignmentsByUserId = new Map(
    assignments.map((assignment) => [
      assignment.userId,
      assignment,
    ])
  );

  const assignedMembers = [];
  const availableMembers = [];

  for (const membership of workspaceMembers) {
    const user = usersById.get(
      membership.userId
    );

    if (!user) {
      continue;
    }

    const member = {
      id: user.id,
      name: user.fullName,
      email: user.email,
      role: user.role,
      avatar: user.avatar ?? null,
    };

    const assignment =
      assignmentsByUserId.get(user.id);

    if (assignment) {
      assignedMembers.push({
        ...member,
        assignmentId: assignment.id,
        assignedAt: assignment.assignedAt,
        assignedBy: assignment.assignedBy,
      });
    } else {
      availableMembers.push(member);
    }
  }

  const sortByName = (first, second) =>
    first.name.localeCompare(second.name);

  return {
    assignedMembers:
      assignedMembers.sort(sortByName),

    availableMembers:
      availableMembers.sort(sortByName),
  };
}

// READ: Retrieve current project members synchronously.

export function getProjectMembersSnapshot(
  user,
  workspaceId,
  projectId
) {
  const {
    workspaceData,
    projectData,
  } = requireProjectManagementAccess(
    user,
    workspaceId,
    projectId
  );

  return buildMemberCollection(
    workspaceData,
    projectData,
    workspaceId,
    projectId
  );
}

// READ: Retrieve project members asynchronously.

export async function getProjectMembers(
  user,
  workspaceId,
  projectId,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  requireProjectManagementAccess(user, workspaceId, projectId);
  await initializeProjectStorageIfNeeded(() => requireProjectManagementAccess(user, workspaceId, projectId));

  return getProjectMembersSnapshot(
    user,
    workspaceId,
    projectId
  );
}

// CREATE: Assign a workspace member to a project.

export async function assignProjectMember(
  user,
  workspaceId,
  projectId,
  targetUserId,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  return withWorkspaceProjectWriteLock(() => {
    const {
      workspaceData,
      projectData,
    } = requireProjectManagementAccess(
      user,
      workspaceId,
      projectId
    );

    // Verify that the selected user is a workspace member.

    const targetMembership =
      workspaceData.memberships.find(
        (membership) =>
          membership.workspaceId === workspaceId &&
          membership.userId === targetUserId &&
          membership.role === "member"
      );

    if (!targetMembership) {
      throw new Error(
        "Only current workspace members can be assigned to this project."
      );
    }

    // Verify that the user account exists.

    const targetUser = getPublicUsersByIds([
      targetUserId,
    ]).find(
      (item) => item.id === targetUserId
    );

    if (!targetUser) {
      throw new Error(
        "The selected user could not be found."
      );
    }

    // Prevent duplicate project assignments.

    const existingAssignment =
      projectData.projectMembers.find(
        (membership) =>
          membership.projectId === projectId &&
          membership.userId === targetUserId
      );

    if (existingAssignment) {
      throw new Error(
        "This member is already assigned to the project."
      );
    }

    const assignment = {
      id: crypto.randomUUID(),
      projectId,
      userId: targetUserId,
      assignedBy: user.id,
      assignedAt: new Date().toISOString(),
    };

    const updatedData = {
      ...projectData,

      projectMembers: [
        ...projectData.projectMembers,
        assignment,
      ],
    };

    const result = {
      success: true,
      assignment,

      ...buildMemberCollection(
        workspaceData,
        updatedData,
        workspaceId,
        projectId
      ),
    };

    removeMemberTaskAssignments({
      workspaceId,
      projectId,
      userId: targetUserId,
      actorId: user.id,
    });

    saveProjectData(updatedData);

    return result;
  });
}

// DELETE: Remove a member from a project.

export async function removeProjectMember(
  user,
  workspaceId,
  projectId,
  targetUserId,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  return withWorkspaceProjectWriteLock(() => {
    const {
      workspaceData,
      projectData,
    } = requireProjectManagementAccess(
      user,
      workspaceId,
      projectId
    );

    const assignment =
      projectData.projectMembers.find(
        (membership) =>
          membership.projectId === projectId &&
          membership.userId === targetUserId
      );

    if (!assignment) {
      throw new Error(
        "This member is not assigned to the project."
      );
    }

    const updatedData = {
      ...projectData,

      projectMembers:
        projectData.projectMembers.filter(
          (membership) =>
            membership.id !== assignment.id
        ),
    };

    const result = {
      success: true,
      projectId,
      removedUserId: targetUserId,

      ...buildMemberCollection(
        workspaceData,
        updatedData,
        workspaceId,
        projectId
      ),
    };

    removeMemberTaskAssignments({
      workspaceId,
      projectId,
      userId: targetUserId,
      actorId: user.id,
    });

    saveProjectData(updatedData);

    return result;
  });
}
