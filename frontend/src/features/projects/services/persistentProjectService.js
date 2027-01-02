import {
  PROJECT_DEFAULTS,
} from "../constants/projectConstants";

import {
  getProjectData,
  initializeProjectStorageIfNeeded,
  saveProjectData,
  withWorkspaceProjectReadLock,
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
  calculateProjectProgress,
} from "../utils/projectProgress";

import {
  getTaskData,
  saveTaskData,
} from "@/features/tasks/storage/taskStorage";

import {
  getUserWorkspacesSnapshot,
} from "@/features/workspaces/services/workspaceService";

import {
  getPublicUsersByIds,
  requireAuthenticatedUser,
} from "@/features/auth/services/authService";

const REQUEST_DELAY = 800;

// ==========================================
// REQUEST SIMULATION
// ==========================================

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

// ==========================================
// WORKSPACE ACCESS
// ==========================================

function requireWorkspaceAccess(
  user,
  workspaceId
) {
  requireAuthenticatedUser(user);

  const workspaces =
    getUserWorkspacesSnapshot(user);

  const result = workspaces.find(
    (item) =>
      item.workspace.id === workspaceId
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

// ==========================================
// PROJECT LOOKUP
// ==========================================

function requireProject(
  data,
  workspaceId,
  projectId
) {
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

// ==========================================
// PROJECT VALIDATION
// ==========================================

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

// ==========================================
// PROJECT FORMATTING
// ==========================================

function formatProject(
  project,
  projectMembers,
  tasks
) {
  const memberships = projectMembers.filter(
    (member) =>
      member.projectId === project.id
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
      const user = userMap.get(
        membership.userId
      );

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

  // Only calculate progress using tasks
  // belonging to the correct workspace.

  const workspaceTasks = tasks.filter(
    (task) =>
      task.workspaceId === project.workspaceId
  );

  const taskSummary = calculateProjectProgress(
    project.id,
    workspaceTasks
  );

  return {
    ...project,

    // Automatically calculated progress.
    progress: taskSummary.progress,

    taskSummary,

    members,
  };
}

// ==========================================
// READ: WORKSPACE PROJECT SNAPSHOT
// ==========================================

export function getWorkspaceProjectsSnapshot(
  user,
  workspaceId
) {
  const { workspace, membership } =
    requireWorkspaceAccess(
      user,
      workspaceId
    );

  const data = getProjectData({
    persistInitialData: false,
  });

  const visibleProjects = data.projects.filter(
    (project) =>
      project.workspaceId === workspaceId &&
      canViewProject(
        user,
        membership,
        project,
        data.projectMembers
      )
  );

  // No project access means no task information
  // needs to be retrieved.

  if (visibleProjects.length === 0) {
    return {
      workspace,
      membership,
      projects: [],
    };
  }

  const { tasks } = getTaskData();

  const projects = visibleProjects.map(
    (project) =>
      formatProject(
        project,
        data.projectMembers,
        tasks
      )
  );

  return {
    workspace,
    membership,
    projects,
  };
}

export function getProjectsSnapshot(
  user,
  workspaceId
) {
  return getWorkspaceProjectsSnapshot(
    user,
    workspaceId
  ).projects;
}

// ==========================================
// READ: CONFIRMED PROJECT SNAPSHOT
// ==========================================

export async function getConfirmedWorkspaceProjectsSnapshot(
  user,
  workspaceId
) {
  requireAuthenticatedUser(user);

  return withWorkspaceProjectReadLock(() =>
    getWorkspaceProjectsSnapshot(
      user,
      workspaceId
    )
  );
}

// ==========================================
// READ: WORKSPACE PROJECTS
// ==========================================

export async function getWorkspaceProjects(
  user,
  workspaceId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  requireWorkspaceAccess(
    user,
    workspaceId
  );

  await initializeProjectStorageIfNeeded(
    () =>
      requireWorkspaceAccess(
        user,
        workspaceId
      )
  );

  return getConfirmedWorkspaceProjectsSnapshot(
    user,
    workspaceId
  );
}

export async function getProjects(
  user,
  workspaceId,
  options = {}
) {
  const result = await getWorkspaceProjects(
    user,
    workspaceId,
    options
  );

  return result.projects;
}

// ==========================================
// READ: SINGLE PROJECT
// ==========================================

export async function getProject(
  user,
  workspaceId,
  projectId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  requireWorkspaceAccess(
    user,
    workspaceId
  );

  await initializeProjectStorageIfNeeded(
    () =>
      requireWorkspaceAccess(
        user,
        workspaceId
      )
  );

  return withWorkspaceProjectReadLock(() => {
    const { membership } =
      requireWorkspaceAccess(
        user,
        workspaceId
      );

    const data = getProjectData({
      persistInitialData: false,
    });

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

    const { tasks } = getTaskData();

    return formatProject(
      project,
      data.projectMembers,
      tasks
    );
  });
}

// ==========================================
// CREATE: NEW PROJECT
// ==========================================

export async function createProject(
  user,
  workspaceId,
  projectData,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  return withWorkspaceProjectWriteLock(() => {
    const { membership } =
      requireWorkspaceAccess(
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

    const timestamp =
      new Date().toISOString();

    const project = {
      ...PROJECT_DEFAULTS,

      id: crypto.randomUUID(),
      workspaceId,

      ...values,

      progress: 0,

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

    // A newly created project has no tasks.

    const formattedProject = formatProject(
      project,
      updatedData.projectMembers,
      []
    );

    saveProjectData(updatedData);

    return formattedProject;
  });
}

// ==========================================
// UPDATE: EXISTING PROJECT
// ==========================================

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
    const { membership } =
      requireWorkspaceAccess(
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

      // Progress is no longer manually editable.
      // Preserve the legacy storage field.
      progress: project.progress ?? 0,
    });

    const updatedProject = {
      ...project,
      ...values,

      updatedAt: new Date().toISOString(),
    };

    const updatedData = {
      ...data,

      projects: data.projects.map(
        (item) =>
          item.id === projectId
            ? updatedProject
            : item
      ),
    };

    const { tasks } = getTaskData();

    const formattedProject = formatProject(
      updatedProject,
      updatedData.projectMembers,
      tasks
    );

    saveProjectData(updatedData);

    return formattedProject;
  });
}

// ==========================================
// DELETE: PROJECT AND MEMBERSHIPS
// ==========================================

export async function deleteProject(
  user,
  workspaceId,
  projectId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  return withWorkspaceProjectWriteLock(() => {
    const { membership } =
      requireWorkspaceAccess(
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

    const taskData = getTaskData();

    const deletedTaskIds = new Set(
      taskData.tasks
        .filter(
          (task) =>
            task.workspaceId === workspaceId &&
            task.projectId === projectId
        )
        .map((task) => task.id)
    );

    const updatedTaskData = {
      ...taskData,

      tasks: taskData.tasks.filter(
        (task) => !deletedTaskIds.has(task.id)
      ),

      taskAssignments:
        taskData.taskAssignments.filter(
          (assignment) =>
            !deletedTaskIds.has(assignment.taskId)
        ),

      taskActivities:
        taskData.taskActivities.filter(
          (activity) =>
            !deletedTaskIds.has(activity.taskId)
        ),

      taskSubmissions:
        taskData.taskSubmissions.filter(
          (submission) =>
            !deletedTaskIds.has(submission.taskId)
        ),

      taskReviews: taskData.taskReviews.filter(
        (review) => !deletedTaskIds.has(review.taskId)
      ),
    };

    if (deletedTaskIds.size > 0) {
      saveTaskData(updatedTaskData);
    }

    saveProjectData(updatedData);

    return {
      success: true,
      projectId,
    };
  });
}
