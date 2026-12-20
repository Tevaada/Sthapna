import {
  PROJECT_DEFAULTS,
} from "../constants/projectConstants";

import {
  getProjectData,
  initializeProjectStorageIfNeeded,
  saveProjectData,
  withWorkspaceProjectWriteLock,
} from "../storage/projectStorage";

import {
  isValidWorkspaceMembership,
  canCreateProject,
  canViewProject,
  canEditProject,
  canDeleteProject,
} from "../utils/projectPermissions";

import {
  validateProjectData,
} from "../utils/projectValidation";

import {
  getUserWorkspacesSnapshot,
} from "@/features/workspaces/services/workspaceService";

import {
  getPublicUsersByIds,
  requireAuthenticatedUser,
} from "@/features/auth/services/authService";

const REQUEST_DELAY = 800;

// Simulate an asynchronous backend request.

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

// Retrieve the current workspace membership.

function requireWorkspaceAccess(user, workspaceId) {
  const workspaces =
    getUserWorkspacesSnapshot(user);

  const result = workspaces.find(
    (item) => item.workspace.id === workspaceId
  );

  if (
    !result ||
    !isValidWorkspaceMembership(
      user,
      result.membership,
      workspaceId
    )
  ) {
    throw new Error(
      "You do not have access to this workspace."
    );
  }

  return result;
}

// Find a project within the requested workspace.

function requireProject(data, workspaceId, projectId) {
  const project = data.projects.find(
    (item) =>
      item.id === projectId &&
      item.workspaceId === workspaceId
  );

  if (!project) {
    throw new Error("Project not found.");
  }

  return project;
}

// Validate project input before saving.

function requireValidProjectData(projectData) {
  const validation =
    validateProjectData(projectData);

  if (!validation.isValid) {
    const error = new Error(
      Object.values(validation.errors)[0]
    );

    error.fieldErrors = validation.errors;

    throw error;
  }

  return validation.values;
}

// Convert stored memberships into UI-friendly members.

function formatProject(project, projectMembers) {
  const memberships = projectMembers.filter(
    (member) => member.projectId === project.id
  );

  const userIds = memberships.map(
    (member) => member.userId
  );

  const users = getPublicUsersByIds(userIds);

  const userMap = new Map(
    users.map((user) => [user.id, user])
  );

  const members = memberships
    .map((membership) => {
      const user = userMap.get(membership.userId);

      if (!user) {
        return null;
      }

      return {
        id: user.id,
        name: user.fullName,
        avatar: user.avatar ?? null,
      };
    })
    .filter(Boolean);

  return {
    ...project,
    members,
  };
}

// Retrieve projects visible to the current user.

export function getWorkspaceProjectsSnapshot(
  user,
  workspaceId
) {
  const { workspace, membership } = requireWorkspaceAccess(
    user,
    workspaceId
  );

  const data = getProjectData({ persistInitialData: false });

  const projects = data.projects
    .filter(
      (project) =>
        project.workspaceId === workspaceId &&
        canViewProject(
          user,
          membership,
          project,
          data.projectMembers
        )
    )
    .map((project) =>
      formatProject(
        project,
        data.projectMembers
      )
    );

  return { workspace, membership, projects };
}

export function getProjectsSnapshot(user, workspaceId) {
  return getWorkspaceProjectsSnapshot(user, workspaceId).projects;
}

// READ: Retrieve workspace projects.

export async function getWorkspaceProjects(
  user,
  workspaceId,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  requireWorkspaceAccess(user, workspaceId);
  await initializeProjectStorageIfNeeded(() => requireWorkspaceAccess(user, workspaceId));

  return getWorkspaceProjectsSnapshot(
    user,
    workspaceId
  );
}

export async function getProjects(user, workspaceId, options = {}) {
  const result = await getWorkspaceProjects(user, workspaceId, options);
  return result.projects;
}

// READ: Retrieve a single project.

export async function getProject(
  user,
  workspaceId,
  projectId,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  requireWorkspaceAccess(user, workspaceId);
  await initializeProjectStorageIfNeeded(() => requireWorkspaceAccess(user, workspaceId));

  const { membership } = requireWorkspaceAccess(
    user,
    workspaceId
  );

  const data = getProjectData({ persistInitialData: false });

  const project = requireProject(
    data,
    workspaceId,
    projectId
  );

  if (
    !canViewProject(
      user,
      membership,
      project,
      data.projectMembers
    )
  ) {
    throw new Error(
      "You do not have permission to view this project."
    );
  }

  return formatProject(
    project,
    data.projectMembers
  );
}

// CREATE: Create and persist a project.

export async function createProject(
  user,
  workspaceId,
  projectData,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  return withWorkspaceProjectWriteLock(() => {
    const { membership } = requireWorkspaceAccess(
      user,
      workspaceId
    );

    if (
      !canCreateProject(
        user,
        membership,
        workspaceId
      )
    ) {
      throw new Error(
        "You do not have permission to create projects."
      );
    }

    const values =
      requireValidProjectData(projectData);

    const data = getProjectData();

    const timestamp = new Date().toISOString();

    const project = {
      ...PROJECT_DEFAULTS,

      id: crypto.randomUUID(),
      workspaceId,

      ...values,

      createdBy: user.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const updatedData = {
      ...data,

      projects: [
        ...data.projects,
        project,
      ],
    };

    const formattedProject = formatProject(
      project,
      updatedData.projectMembers
    );

    saveProjectData(updatedData);

    return formattedProject;
  });
}

// UPDATE: Update an existing project.

export async function updateProject(
  user,
  workspaceId,
  projectId,
  projectData,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  return withWorkspaceProjectWriteLock(() => {
    const { membership } = requireWorkspaceAccess(
      user,
      workspaceId
    );

    const data = getProjectData();

    const project = requireProject(
      data,
      workspaceId,
      projectId
    );

    if (
      !canEditProject(
        user,
        membership,
        project
      )
    ) {
      throw new Error(
        "You do not have permission to edit this project."
      );
    }

    const values = requireValidProjectData({
      ...project,
      ...projectData,
    });

    const updatedProject = {
      ...project,
      ...values,
      updatedAt: new Date().toISOString(),
    };

    const updatedData = {
      ...data,

      projects: data.projects.map((item) =>
        item.id === projectId
          ? updatedProject
          : item
      ),
    };

    const formattedProject = formatProject(
      updatedProject,
      updatedData.projectMembers
    );

    saveProjectData(updatedData);

    return formattedProject;
  });
}

// DELETE: Delete a project and its memberships.

export async function deleteProject(
  user,
  workspaceId,
  projectId,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  return withWorkspaceProjectWriteLock(() => {
    const { membership } = requireWorkspaceAccess(
      user,
      workspaceId
    );

    const data = getProjectData();

    const project = requireProject(
      data,
      workspaceId,
      projectId
    );

    if (
      !canDeleteProject(
        user,
        membership,
        project
      )
    ) {
      throw new Error(
        "You do not have permission to delete this project."
      );
    }

    const updatedData = {
      ...data,

      projects: data.projects.filter(
        (item) => item.id !== projectId
      ),

      projectMembers: data.projectMembers.filter(
        (member) =>
          member.projectId !== projectId
      ),
    };

    saveProjectData(updatedData);

    return {
      success: true,
      projectId,
    };
  });
}
