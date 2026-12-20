
import {
  getTaskData,
  initializeTaskStorage,
  saveTaskData,
  TASK_STORAGE_KEY,
} from "../storage/taskStorage";

import {
  TASK_DEFAULTS,
} from "../constants/taskConstants";

import {
  validateTaskData,
  isValidTaskStatus,
} from "../utils/taskValidation";
import { getTaskEditVersion, taskMutationError } from "../utils/taskMutationError";

import {
  canViewTask,
  canManageTasks,
  canCreateTask,
  canEditTask,
  canDeleteTask,
  canUpdateTaskStatus,
  canManageTaskMembers,
  isEligibleTaskAssignee,
  isTaskInProject,
} from "../utils/taskPermissions";

import {
  isValidWorkspaceMembership,
} from "@/features/projects/utils/projectPermissions";

import {
  getProjectData,
  withWorkspaceProjectReadLock,
  withWorkspaceProjectWriteLock,
} from "@/features/projects/storage/projectStorage";

import {
  getUserWorkspacesSnapshot,
} from "@/features/workspaces/services/workspaceService";

import {
  readWorkspaceData,
} from "@/features/workspaces/services/workspaceStorage";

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
// ACCESS AND VALIDATION HELPERS
// ==========================================

function requireWorkspaceAccess(user, workspaceId) {
  requireAuthenticatedUser(user);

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
    throw taskMutationError("permission",
      "You do not have access to this workspace."
    );
  }

  return result;
}

function requireProject(
  projectData,
  workspaceId,
  projectId
) {
  const project = projectData.projects.find(
    (item) =>
      item.id === projectId &&
      item.workspaceId === workspaceId
  );

  if (!project) {
    throw taskMutationError("missing", "Project not found.");
  }

  return project;
}

function requireTask(
  taskData,
  workspaceId,
  taskId
) {
  const task = taskData.tasks.find(
    (item) =>
      item.id === taskId &&
      item.workspaceId === workspaceId
  );

  if (!task) {
    throw taskMutationError("missing", "Task not found.");
  }

  return task;
}

function requireValidTaskData(taskData) {
  const validation =
    validateTaskData(taskData);

  if (!validation.isValid) {
    const error = taskMutationError("validation",
      Object.values(validation.errors)[0]
    );

    error.fieldErrors = validation.errors;

    throw error;
  }

  return validation.values;
}

// Only an explicitly rejected operation or verified rollback is safe to retry.
async function performTaskMutation(user, options, operation) {
  let writeAttempted = false;
  try {
    requireAuthenticatedUser(user);
    await simulateRequest(options);
    return await withWorkspaceProjectWriteLock(() => {
      options.assertActive?.();
      return operation((data) => {
        writeAttempted = true;
        return saveTaskData(data);
      });
    });
  } catch (error) {
    if (["permission", "missing", "validation", "conflict", "scope", "rejected"].includes(error?.code)) {
      throw error;
    }
    if (!writeAttempted || error?.mutationOutcome === "rejected") {
      throw taskMutationError("rejected", error.message || "The task operation was rejected.");
    }
    throw taskMutationError("uncertain", "The task operation could not be confirmed. Refresh and check your tasks before trying again.");
  }
}

function getTaskAccessContext(user, workspaceId) {
  const { workspace, membership } =
    requireWorkspaceAccess(user, workspaceId);

  const projectData = getProjectData({ persistInitialData: false });

  const taskData = getTaskData();

  const workspaceData = readWorkspaceData();

  return {
    workspace,
    membership,
    projectData,
    taskData,
    workspaceData,
  };
}

// ==========================================
// TASK ASSIGNMENT VALIDATION
// ==========================================

function getValidTaskAssignments(
  taskData,
  projectData,
  workspaceData
) {
  const projectsById = new Map(
    projectData.projects.map((project) => [
      project.id,
      project,
    ])
  );

  const tasksById = new Map(
    taskData.tasks.map((task) => [
      task.id,
      task,
    ])
  );

  const projectMemberships = new Set(
    projectData.projectMembers.map((member) =>
      JSON.stringify([
        member.projectId,
        member.userId,
      ])
    )
  );

  const workspaceMemberships = new Set(
    workspaceData.memberships
      .filter(
        (membership) =>
          membership.role === "member"
      )
      .map((membership) =>
        JSON.stringify([
          membership.workspaceId,
          membership.userId,
        ])
      )
  );

  return taskData.taskAssignments.filter(
    (assignment) => {
      const task = tasksById.get(
        assignment.taskId
      );

      if (!task) {
        return false;
      }

      const project = projectsById.get(
        task.projectId
      );

      if (!isTaskInProject(task, project)) {
        return false;
      }

      const hasProjectMembership =
        projectMemberships.has(
          JSON.stringify([
            task.projectId,
            assignment.userId,
          ])
        );

      const hasWorkspaceMembership =
        workspaceMemberships.has(
          JSON.stringify([
            task.workspaceId,
            assignment.userId,
          ])
        );

      return (
        hasProjectMembership &&
        hasWorkspaceMembership
      );
    }
  );
}

// ==========================================
// TASK RESPONSE FORMATTING
// ==========================================

function formatTask(
  task,
  project,
  taskAssignments
) {
  const assignments = taskAssignments.filter(
    (assignment) =>
      assignment.taskId === task.id
  );

  const userIds = assignments.map(
    (assignment) => assignment.userId
  );

  const users = getPublicUsersByIds(userIds);

  const userMap = new Map(
    users.map((user) => [user.id, user])
  );

  const assignees = assignments
    .map((assignment) => {
      const user = userMap.get(
        assignment.userId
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

  return {
    ...task,

    projectName: project.name,

    assigneeIds: assignees.map(
      (assignee) => assignee.id
    ),

    assignees,
  };
}

// ==========================================
// READ: WORKSPACE TASK SNAPSHOT
// ==========================================

export function getWorkspaceTasksSnapshot(
  user,
  workspaceId
) {
  const {
    workspace,
    membership,
    projectData,
    taskData,
    workspaceData,
  } = getTaskAccessContext(
    user,
    workspaceId
  );

  const projectsById = new Map(
    projectData.projects
      .filter(
        (project) =>
          project.workspaceId === workspaceId
      )
      .map((project) => [
        project.id,
        project,
      ])
  );

  const taskAssignments =
    getValidTaskAssignments(
      taskData,
      projectData,
      workspaceData
    );

  const tasks = taskData.tasks
    .filter((task) => {
      if (task.workspaceId !== workspaceId) {
        return false;
      }

      const project = projectsById.get(
        task.projectId
      );

      return canViewTask(
        user,
        membership,
        task,
        project,
        projectData.projectMembers,
        taskAssignments
      );
    })
    .map((task) =>
      formatTask(
        task,
        projectsById.get(task.projectId),
        taskAssignments
      )
    );

  return {
    workspace,
    membership,

    isManager: canManageTasks(
      user,
      membership,
      workspaceId
    ),

    tasks,
  };
}

export function getTasksSnapshot(
  user,
  workspaceId
) {
  return getWorkspaceTasksSnapshot(
    user,
    workspaceId
  ).tasks;
}

// ==========================================
// READ: WORKSPACE TASKS
// ==========================================

export async function getWorkspaceTasks(
  user,
  workspaceId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  return getConfirmedWorkspaceTasksSnapshot(user, workspaceId);
}

export async function getConfirmedWorkspaceTasksSnapshot(user, workspaceId) {
  return readInitializedTasks(user, workspaceId, () =>
    getWorkspaceTasksSnapshot(user, workspaceId)
  );
}

async function readInitializedTasks(user, workspaceId, read) {
  requireAuthenticatedUser(user);

  const result = await withWorkspaceProjectReadLock(() => {
    requireWorkspaceAccess(user, workspaceId);
    return window.localStorage.getItem(TASK_STORAGE_KEY) === null ? null : read();
  });

  if (result !== null) return result;

  await initializeTaskStorage({
    beforeInitialize: () => requireWorkspaceAccess(user, workspaceId),
  });

  return withWorkspaceProjectReadLock(read);
}

export async function getTasks(
  user,
  workspaceId,
  options = {}
) {
  const result = await getWorkspaceTasks(
    user,
    workspaceId,
    options
  );

  return result.tasks;
}

// ==========================================
// READ: SINGLE TASK
// ==========================================

export async function getTask(
  user,
  workspaceId,
  taskId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  return readInitializedTasks(user, workspaceId, () => getTaskSnapshot(user, workspaceId, taskId));
}

function getTaskSnapshot(user, workspaceId, taskId) {
  const {
    membership,
    projectData,
    taskData,
    workspaceData,
  } = getTaskAccessContext(
    user,
    workspaceId
  );

  const task = requireTask(
    taskData,
    workspaceId,
    taskId
  );

  const project = requireProject(
    projectData,
    workspaceId,
    task.projectId
  );

  const taskAssignments =
    getValidTaskAssignments(
      taskData,
      projectData,
      workspaceData
    );

  if (
    !canViewTask(
      user,
      membership,
      task,
      project,
      projectData.projectMembers,
      taskAssignments
    )
  ) {
    throw new Error(
      "You do not have permission to view this task."
    );
  }

  return formatTask(
    task,
    project,
    taskAssignments
  );
}

// ==========================================
// CREATE: NEW TASK
// ==========================================

export async function createTask(
  user,
  workspaceId,
  input,
  options = {}
) {
  return performTaskMutation(user, options, (save) => {
    const {
      membership,
      projectData,
      taskData,
    } = getTaskAccessContext(
      user,
      workspaceId
    );

    if (
      !canManageTasks(
        user,
        membership,
        workspaceId
      )
    ) {
      throw taskMutationError("permission", "You do not have permission to create tasks."
      );
    }

    const values =
      requireValidTaskData(input);

    const project = requireProject(
      projectData,
      workspaceId,
      values.projectId
    );

    if (
      !canCreateTask(
        user,
        membership,
        project
      )
    ) {
      throw taskMutationError("permission", "You do not have permission to create this task."
      );
    }

    const timestamp =
      new Date().toISOString();

    const task = {
      ...TASK_DEFAULTS,

      ...values,

      id: crypto.randomUUID(),
      workspaceId,

      createdBy: user.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const updatedData = {
      ...taskData,

      tasks: [
        ...taskData.tasks,
        task,
      ],
    };

    const formattedTask = formatTask(
      task,
      project,
      []
    );

    save(updatedData);

    return formattedTask;
  });
}

// ==========================================
// UPDATE: TASK INFORMATION
// ==========================================

export async function updateTask(
  user,
  workspaceId,
  taskId,
  input,
  options = {}
) {
  return performTaskMutation(user, options, (save) => {
    const {
      membership,
      projectData,
      taskData,
      workspaceData,
    } = getTaskAccessContext(
      user,
      workspaceId
    );

    const task = requireTask(
      taskData,
      workspaceId,
      taskId
    );

    const project = requireProject(
      projectData,
      workspaceId,
      task.projectId
    );

    if (
      !canEditTask(
        user,
        membership,
        task,
        project
      )
    ) {
      throw taskMutationError("permission", "You do not have permission to edit this task."
      );
    }

    if (options.expectedVersion !== undefined &&
        options.expectedVersion !== getTaskEditVersion(task)) {
      throw taskMutationError("conflict", "This task changed since editing began. Load the latest version before saving.");
    }

    // A task cannot be moved to another project.
    if (
      input?.projectId !== undefined &&
      input.projectId !== task.projectId
    ) {
      throw new Error(
        "A task cannot be moved to another project."
      );
    }

    const values = requireValidTaskData({
      ...task,
      ...input,
      projectId: task.projectId,
    });

    const updatedTask = {
      ...task,
      ...values,

      updatedAt:
        new Date().toISOString(),
    };

    const updatedData = {
      ...taskData,

      tasks: taskData.tasks.map(
        (item) =>
          item.id === taskId
            ? updatedTask
            : item
      ),
    };

    const taskAssignments =
      getValidTaskAssignments(
        updatedData,
        projectData,
        workspaceData
      );

    const formattedTask = formatTask(
      updatedTask,
      project,
      taskAssignments
    );

    save(updatedData);

    return formattedTask;
  });
}

// ==========================================
// UPDATE: TASK STATUS
// ==========================================

export async function updateTaskStatus(
  user,
  workspaceId,
  taskId,
  status,
  options = {}
) {
  return performTaskMutation(
    user,
    options,
    (save) => {
      const {
        membership,
        projectData,
        taskData,
        workspaceData,
      } = getTaskAccessContext(
        user,
        workspaceId
      );

      // Retrieve the current task.

      const task = requireTask(
        taskData,
        workspaceId,
        taskId
      );

      // Retrieve the parent project.

      const project = requireProject(
        projectData,
        workspaceId,
        task.projectId
      );

      // Retrieve currently valid assignments.

      const taskAssignments =
        getValidTaskAssignments(
          taskData,
          projectData,
          workspaceData
        );

      // Verify status update permission.

      if (
        !canUpdateTaskStatus(
          user,
          membership,
          task,
          project,
          projectData.projectMembers,
          taskAssignments
        )
      ) {
        throw taskMutationError(
          "permission",
          "You do not have permission to update this task's status."
        );
      }

      // Validate the requested status.

      if (!isValidTaskStatus(status)) {
        throw taskMutationError(
          "validation",
          "Please select a valid task status."
        );
      }

      // Prevent overwriting concurrent changes.

      if (
        options.expectedVersion !== undefined &&
        options.expectedVersion !==
          getTaskEditVersion(task)
      ) {
        throw taskMutationError(
          "conflict",
          "This task has changed. Refresh the task before updating its status."
        );
      }

      // Avoid unnecessary storage writes.

      if (task.status === status) {
        return formatTask(
          task,
          project,
          taskAssignments
        );
      }

      // Update only the task status and timestamp.

      const updatedTask = {
        ...task,
        status,
        updatedAt: new Date().toISOString(),
      };

      // Preserve all other tasks and assignments.

      const updatedData = {
        ...taskData,

        tasks: taskData.tasks.map(
          (item) =>
            item.id === taskId
              ? updatedTask
              : item
        ),
      };

      // Prepare the response before saving.

      const formattedTask = formatTask(
        updatedTask,
        project,
        taskAssignments
      );

      // Save through the coordinated mutation.

      save(updatedData);

      return formattedTask;
    }
  );
}

// ==========================================
// DELETE: TASK AND ASSIGNMENTS
// ==========================================

export async function deleteTask(
  user,
  workspaceId,
  taskId,
  options = {}
) {
  return performTaskMutation(user, options, (save) => {
    const {
      membership,
      projectData,
      taskData,
    } = getTaskAccessContext(
      user,
      workspaceId
    );

    const task = requireTask(
      taskData,
      workspaceId,
      taskId
    );

    const project = requireProject(
      projectData,
      workspaceId,
      task.projectId
    );

    if (
      !canDeleteTask(
        user,
        membership,
        task,
        project
      )
    ) {
      throw taskMutationError("permission", "You do not have permission to delete this task."
      );
    }

    const updatedData = {
      ...taskData,

      tasks: taskData.tasks.filter(
        (item) => item.id !== taskId
      ),

      taskAssignments:
        taskData.taskAssignments.filter(
          (assignment) =>
            assignment.taskId !== taskId
        ),
    };

    save(updatedData);

    return {
      success: true,
      taskId,
      projectId: task.projectId,
    };
  });
}


// ==========================================
// TASK MEMBER MANAGEMENT ACCESS
// ==========================================

function requireTaskMemberManagementAccess(
  user,
  workspaceId,
  taskId
) {
  const context = getTaskAccessContext(
    user,
    workspaceId
  );

  const {
    workspace,
    membership,
    projectData,
    taskData,
  } = context;

  // Verify management permission before
  // retrieving protected task information.

  if (
    workspace.ownerId !== user.id ||
    !canManageTasks(
      user,
      membership,
      workspaceId
    )
  ) {
    throw taskMutationError(
      "permission",
      "You do not have permission to manage task members."
    );
  }

  const task = requireTask(
    taskData,
    workspaceId,
    taskId
  );

  const project = requireProject(
    projectData,
    workspaceId,
    task.projectId
  );

  if (
    !canManageTaskMembers(
      user,
      membership,
      task,
      project
    )
  ) {
    throw taskMutationError(
      "permission",
      "You do not have permission to manage this task's members."
    );
  }

  return {
    ...context,
    task,
    project,
  };
}

// ==========================================
// BUILD TASK MEMBER COLLECTION
// ==========================================

function buildTaskMemberCollection({
  task,
  project,
  taskData,
  projectData,
  workspaceData,
}) {
  // Retrieve eligible workspace members.

  const eligibleUserIds = [
    ...new Set(
      workspaceData.memberships
        .filter((membership) =>
          isEligibleTaskAssignee(
            membership.userId,
            project,
            workspaceData.memberships,
            projectData.projectMembers
          )
        )
        .map((membership) => membership.userId)
    ),
  ];

  // Retrieve public user information.

  const users = getPublicUsersByIds(
    eligibleUserIds
  );

  // Retrieve valid assignments.

  const validAssignments =
    getValidTaskAssignments(
      taskData,
      projectData,
      workspaceData
    ).filter(
      (assignment) =>
        assignment.taskId === task.id
    );

  const assignmentsByUserId = new Map(
    validAssignments.map((assignment) => [
      assignment.userId,
      assignment,
    ])
  );

  const assignedMembers = [];
  const availableMembers = [];

  for (const user of users) {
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
        assignedBy: assignment.assignedBy,
        assignedAt: assignment.assignedAt,
      });
    } else {
      availableMembers.push(member);
    }
  }

  const sortByName = (first, second) =>
    first.name.localeCompare(second.name);

  return {
    taskId: task.id,
    projectId: project.id,

    assignedMembers:
      assignedMembers.sort(sortByName),

    availableMembers:
      availableMembers.sort(sortByName),
  };
}

// ==========================================
// READ: CONFIRMED TASK MEMBER SNAPSHOT
// ==========================================

export async function getConfirmedTaskMembersSnapshot(
  user,
  workspaceId,
  taskId,
  options = {}
) {
  return readInitializedTasks(
    user,
    workspaceId,
    () => {
      options.assertActive?.();

      const context =
        requireTaskMemberManagementAccess(
          user,
          workspaceId,
          taskId
        );

      return buildTaskMemberCollection(
        context
      );
    }
  );
}

// ==========================================
// READ: TASK MEMBERS
// ==========================================

export async function getTaskMembers(
  user,
  workspaceId,
  taskId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  options.assertActive?.();

  return getConfirmedTaskMembersSnapshot(
    user,
    workspaceId,
    taskId,
    options
  );
}

// ==========================================
// CREATE: ASSIGN TASK MEMBER
// ==========================================

export async function assignTaskMember(
  user,
  workspaceId,
  taskId,
  targetUserId,
  options = {}
) {
  return performTaskMutation(
    user,
    options,
    (save) => {
      const context =
        requireTaskMemberManagementAccess(
          user,
          workspaceId,
          taskId
        );

      const {
        task,
        project,
        taskData,
        projectData,
        workspaceData,
      } = context;

      // Validate target user ID.

      if (
        typeof targetUserId !== "string" ||
        !targetUserId.trim()
      ) {
        throw taskMutationError(
          "validation",
          "Please select a valid member."
        );
      }

      // Verify current assignment eligibility.

      const isEligible =
        isEligibleTaskAssignee(
          targetUserId,
          project,
          workspaceData.memberships,
          projectData.projectMembers
        );

      if (!isEligible) {
        throw taskMutationError(
          "permission",
          "Only current project members can be assigned to this task."
        );
      }

      // Verify that the user account exists.

      const targetUser =
        getPublicUsersByIds([
          targetUserId,
        ]).find(
          (item) =>
            item.id === targetUserId
        );

      if (!targetUser) {
        throw taskMutationError(
          "missing",
          "The selected member could not be found."
        );
      }

      // Prevent duplicate assignments.

      const existingAssignment =
        taskData.taskAssignments.find(
          (assignment) =>
            assignment.taskId === task.id &&
            assignment.userId === targetUserId
        );

      if (existingAssignment) {
        throw taskMutationError(
          "conflict",
          "This member is already assigned to the task."
        );
      }

      // Create a new assignment record.

      const assignment = {
        id: crypto.randomUUID(),
        taskId: task.id,
        userId: targetUserId,
        assignedBy: user.id,
        assignedAt: new Date().toISOString(),
      };

      const updatedData = {
        ...taskData,

        taskAssignments: [
          ...taskData.taskAssignments,
          assignment,
        ],
      };

      // Prepare the response before saving.

      const result = {
        success: true,
        taskId: task.id,
        projectId: project.id,
        assignedUserId: targetUserId,
        assignment,

        ...buildTaskMemberCollection({
          ...context,
          taskData: updatedData,
        }),
      };

      // Save through the coordinated mutation.

      save(updatedData);

      return result;
    }
  );
}

// ==========================================
// DELETE: REMOVE TASK MEMBER
// ==========================================

export async function removeTaskMember(
  user,
  workspaceId,
  taskId,
  targetUserId,
  options = {}
) {
  return performTaskMutation(
    user,
    options,
    (save) => {
      const context =
        requireTaskMemberManagementAccess(
          user,
          workspaceId,
          taskId
        );

      const {
        task,
        project,
        taskData,
      } = context;

      // Validate target user ID.

      if (
        typeof targetUserId !== "string" ||
        !targetUserId.trim()
      ) {
        throw taskMutationError(
          "validation",
          "Please select a valid member."
        );
      }

      // Retrieve the existing assignment.

      const assignment =
        taskData.taskAssignments.find(
          (item) =>
            item.taskId === task.id &&
            item.userId === targetUserId
        );

      if (!assignment) {
        throw taskMutationError(
          "missing",
          "This member is not assigned to the task."
        );
      }

      // Optionally protect against removing
      // a newer replacement assignment.

      if (
        options.expectedAssignmentId !==
          undefined &&
        options.expectedAssignmentId !==
          assignment.id
      ) {
        throw taskMutationError(
          "conflict",
          "This assignment has changed. Refresh the member list before removing it."
        );
      }

      // Remove only the selected assignment.

      const updatedData = {
        ...taskData,

        taskAssignments:
          taskData.taskAssignments.filter(
            (item) =>
              item.id !== assignment.id
          ),
      };

      const result = {
        success: true,
        taskId: task.id,
        projectId: project.id,
        removedUserId: targetUserId,
        removedAssignmentId: assignment.id,

        ...buildTaskMemberCollection({
          ...context,
          taskData: updatedData,
        }),
      };

      save(updatedData);

      return result;
    }
  );
}

