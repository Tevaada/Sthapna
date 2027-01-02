import { prepareTaskAttachments } from "../utils/taskAttachment";
import {
  saveTaskAttachments,
  getStoredTaskAttachment,
  getStoredTaskAttachmentIds,
  deleteStoredTaskAttachments,
} from "../storage/taskAttachmentStorage";

import {
  TASK_ACTIVITY_TYPE,
} from "../constants/taskActivityConstants";

import {
  canManageTaskReviews,
  canReviewTaskSubmission,
  canSubmitTask,
  canViewTaskSubmission,
} from "../utils/taskPermissions";

import { TASK_SUBMISSION_STATUS } from "../constants/taskSubmissionConstants";
import { validateTaskReviewInput } from "../utils/taskReviewValidation";
import { createTaskReview, applyTaskReview } from "../utils/taskReview";

import {
  validateTaskSubmissionInput,
} from "../utils/taskSubmissionValidation";

import {
  createTaskSubmission,
  sortTaskSubmissions,
} from "../utils/taskSubmission";

import {
  createTaskActivity,
  createTaskUpdateActivities,
  appendTaskActivities,
  removeTaskActivities,
} from "../utils/taskActivity";
import {
  getTaskData,
  initializeTaskStorage,
  isTaskStorageInitialized,
  saveTaskData,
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

// Schedule surfaces need only deadline and event metadata. Keep private evidence
// and feedback inside the submission service and its dedicated routes.
export async function getWorkspaceSchedule(user, workspaceId) {
  return readInitializedTasks(user, workspaceId, () => {
    const { workspace, membership, tasks, isManager } = getWorkspaceTasksSnapshot(user, workspaceId);
    const { taskAssignments, taskActivities, taskSubmissions, taskReviews } = getTaskData();
    const canReview = isManager && workspace.ownerId === user.id;
    const reviews = new Map(taskReviews.map((review) => [review.submissionId, review]));
    const visibleTaskIds = new Set(tasks.map(({ id }) => id));
    const submissionsByTask = new Map();
    const submitterIds = new Set();
    for (const entry of taskSubmissions) {
      if (entry.workspaceId !== workspaceId || !visibleTaskIds.has(entry.taskId) ||
        (!canReview && entry.submittedBy !== user.id)) continue;
      if (!submissionsByTask.has(entry.taskId)) submissionsByTask.set(entry.taskId, []);
      submissionsByTask.get(entry.taskId).push(entry);
      submitterIds.add(entry.submittedBy);
    }
    const submitters = new Map(getPublicUsersByIds([...submitterIds]).map(({ id, fullName }) => [id, fullName]));

    return tasks.map((task) => {
      const assignment = membership.role === "member" && task.assigneeIds.includes(user.id)
        ? taskAssignments.find((entry) => entry.taskId === task.id && entry.userId === user.id)
        : null;
      const submissions = sortTaskSubmissions(submissionsByTask.get(task.id) ?? [])
        .map(({ id, status, submittedAt, submittedBy, attempt }) => {
          const review = reviews.get(id);
          return {
            id, status, submittedAt, submittedBy, attempt,
            submitter: { name: submitters.get(submittedBy) ?? "Unknown user" },
            canReview: canReview && status === TASK_SUBMISSION_STATUS.SUBMITTED && submittedBy !== user.id,
            review: review ? { id: review.id, reviewedAt: review.reviewedAt, reviewedBy: review.reviewedBy } : null,
          };
        });
      return {
        task: { id: task.id, title: task.title, projectId: task.projectId, projectName: task.projectName, status: task.status, dueDate: task.dueDate },
        workspace: { id: workspace.id, name: workspace.name },
        assignment,
        canReview,
        submissions,
        deadlineChanges: assignment ? taskActivities.filter((event) =>
          event.taskId === task.id && event.type === TASK_ACTIVITY_TYPE.DEADLINE_CHANGED &&
          Date.parse(event.createdAt) >= Date.parse(assignment.assignedAt)
        ).map(({ id, actorId, createdAt }) => ({ id, actorId, createdAt })) : [],
      };
    });
  });
}

async function readInitializedTasks(user, workspaceId, read) {
  requireAuthenticatedUser(user);

  const result = await withWorkspaceProjectReadLock(() => {
    requireWorkspaceAccess(user, workspaceId);
    return isTaskStorageInitialized() ? read() : null;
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

export async function getProjectTaskAssignees(user, workspaceId, projectId) {
  return readInitializedTasks(user, workspaceId, () => {
    const { membership, projectData, workspaceData } = getTaskAccessContext(user, workspaceId);
    const project = requireProject(projectData, workspaceId, projectId);
    if (!canCreateTask(user, membership, project)) {
      throw taskMutationError("permission", "You do not have permission to manage task members.");
    }
    return getEligibleTaskMembers(project, projectData, workspaceData);
  });
}

function newTaskAssignment(task, userId, actorId) {
  return {
    id: crypto.randomUUID(),
    taskId: task.id,
    userId,
    assignedBy: actorId,
    assignedAt: new Date().toISOString(),
  };
}

function assignmentActivity(task, assignment, actorId, added) {
  return createTaskActivity({
    task,
    actorId,
    type: added ? TASK_ACTIVITY_TYPE.ASSIGNEE_ADDED : TASK_ACTIVITY_TYPE.ASSIGNEE_REMOVED,
    createdAt: added ? assignment.assignedAt : undefined,
    changes: [{
      field: "assigneeId",
      previousValue: added ? null : assignment.userId,
      newValue: added ? assignment.userId : null,
    }],
  });
}

function applyTaskAssignees(context, task, project, actorId, requested, expected) {
  const { taskData, projectData, workspaceData } = context;
  if (requested === undefined) return { taskData, activities: [] };

  if (!Array.isArray(requested) || requested.some((id) => typeof id !== "string" || !id.trim())) {
    throw taskMutationError("validation", "Select valid project members.");
  }

  const current = taskData.taskAssignments.filter(({ taskId }) => taskId === task.id);
  const currentIds = new Set(current.map(({ userId }) => userId));
  if (expected !== undefined && (expected.length !== currentIds.size || expected.some((id) => !currentIds.has(id)))) {
    throw taskMutationError("conflict", "The task assignees changed. Load the latest version before saving.");
  }

  const requestedIds = new Set(requested);
  const eligible = new Set(getEligibleTaskMembers(project, projectData, workspaceData).map(({ id }) => id));
  if ([...requestedIds].some((id) => !eligible.has(id))) {
    throw taskMutationError("validation", "One or more selected members are no longer eligible. Review the assignees and try again.");
  }

  const removed = current.filter(({ userId }) => !requestedIds.has(userId));
  const added = [...requestedIds].filter((id) => !currentIds.has(id)).map((id) => newTaskAssignment(task, id, actorId));
  return {
    taskData: {
      ...taskData,
      taskAssignments: taskData.taskAssignments.filter(({ taskId, userId }) => taskId !== task.id || requestedIds.has(userId)).concat(added),
    },
    activities: [
      ...removed.map((assignment) => assignmentActivity(task, assignment, actorId, false)),
      ...added.map((assignment) => assignmentActivity(task, assignment, actorId, true)),
    ],
  };
}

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
      workspaceData,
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

    const assigned = applyTaskAssignees({ taskData: updatedData, projectData, workspaceData }, task, project, user.id, options.assigneeIds);
    const formattedTask = formatTask(
      task,
      project,
      assigned.taskData.taskAssignments
    );

    const activity = createTaskActivity({
      task,
      actorId: user.id,
      type: TASK_ACTIVITY_TYPE.CREATED,
      createdAt: task.createdAt,
    });

    save(
      appendTaskActivities(assigned.taskData, [activity, ...assigned.activities])
    );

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

    const assigned = applyTaskAssignees(
      { taskData: updatedData, projectData, workspaceData }, updatedTask, project,
      user.id, options.assigneeIds, options.expectedAssigneeIds
    );
    const taskAssignments =
      getValidTaskAssignments(
        assigned.taskData,
        projectData,
        workspaceData
      );

    const formattedTask = formatTask(
      updatedTask,
      project,
      taskAssignments
    );

    const activities = createTaskUpdateActivities({
      previousTask: task,
      updatedTask,
      actorId: user.id,
    });

    save(
      appendTaskActivities(assigned.taskData, [...activities, ...assigned.activities])
    );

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

      const activities = createTaskUpdateActivities({
        previousTask: task,
        updatedTask,
        actorId: user.id,
      });

      save(
        appendTaskActivities(updatedData, activities)
      );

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

      taskSubmissions:
        taskData.taskSubmissions.filter(
          (submission) =>
            submission.taskId !== taskId
        ),

      taskReviews: taskData.taskReviews.filter(
        (review) => review.taskId !== taskId
      ),
    };

    save(
      removeTaskActivities(updatedData, task.id)
    );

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

function getEligibleTaskMembers(project, projectData, workspaceData) {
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

  return getPublicUsersByIds(eligibleUserIds).map((user) => ({
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role,
    avatar: user.avatar ?? null,
  })).sort((first, second) => first.name.localeCompare(second.name));
}

function buildTaskMemberCollection({ task, project, taskData, projectData, workspaceData }) {
  const members = getEligibleTaskMembers(project, projectData, workspaceData);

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

  for (const member of members) {
    const assignment = assignmentsByUserId.get(member.id);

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

  return {
    taskId: task.id,
    projectId: project.id,

    assignedMembers,
    availableMembers,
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

      const assignment = newTaskAssignment(task, targetUserId, user.id);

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

      const activity = assignmentActivity(task, assignment, user.id, true);

      save(
        appendTaskActivities(updatedData, [activity])
      );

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

      const activity = assignmentActivity(task, assignment, user.id, false);

      save(
        appendTaskActivities(updatedData, [activity])
      );

      return result;
    }
  );
}

export async function getTaskActivities(
  user,
  workspaceId,
  taskId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  return readInitializedTasks(
    user,
    workspaceId,
    () => {
      options.assertActive?.();

      // Reuse existing task visibility permissions.
      getTaskSnapshot(user, workspaceId, taskId);

      const taskData = getTaskData();

      const activities = taskData.taskActivities
        .filter(
          (activity) =>
            activity.workspaceId === workspaceId &&
            activity.taskId === taskId
        )
        .reverse()
        .sort(
          (first, second) =>
            Date.parse(second.createdAt) -
            Date.parse(first.createdAt)
        );

      const userIds = [
        ...new Set(
          activities.flatMap((activity) => [
            activity.actorId,
            ...activity.changes
              .filter(
                (change) =>
                  change.field === "assigneeId"
              )
              .flatMap((change) => [
                change.previousValue,
                change.newValue,
              ])
              .filter(Boolean),
          ])
        ),
      ];

      const users = getPublicUsersByIds(userIds);

      const usersById = new Map(
        users.map((user) => [
          user.id,
          user,
        ])
      );

      function formatUser(userId) {
        if (!userId) return null;

        const user = usersById.get(userId);

        return {
          id: userId,
          name: user?.fullName ?? "Unknown user",
          avatar: user?.avatar ?? null,
        };
      }

      return activities.map((activity) => ({
        ...activity,

        actor: formatUser(activity.actorId),

        changes: activity.changes.map((change) => ({
          ...change,

          ...(change.field === "assigneeId"
            ? {
                previousUser: formatUser(
                  change.previousValue
                ),
                newUser: formatUser(
                  change.newValue
                ),
              }
            : {}),
        })),
      }));
    }
  );
}


// ==========================================
// TASK SUBMISSION ACCESS
// ==========================================

function getTaskSubmissionContext(
  user,
  workspaceId,
  taskId
) {
  const context = getTaskAccessContext(
    user,
    workspaceId
  );

  const {
    membership,
    taskData,
    projectData,
    workspaceData,
  } = context;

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
    throw taskMutationError(
      "permission",
      "You do not have access to this task."
    );
  }

  return {
    ...context,
    task,
    project,
    taskAssignments,
  };
}

// ==========================================
// SUBMISSION RESPONSE FORMATTING
// ==========================================

function formatTaskSubmissions(submissions, reviews = []) {
  const reviewsBySubmissionId = new Map(
    reviews.map((review) => [review.submissionId, review])
  );
  const userIds = new Set();

  for (const submission of submissions) {
    userIds.add(submission.submittedBy);
    const review = reviewsBySubmissionId.get(submission.id);
    if (review) userIds.add(review.reviewedBy);
  }

  const usersById = new Map(
    getPublicUsersByIds([...userIds]).map((user) => [user.id, user])
  );

  function formatUser(id) {
    const user = usersById.get(id);
    return { id, name: user?.fullName ?? "Unknown user", avatar: user?.avatar ?? null };
  }

  return submissions.map((submission) => {
    const review = reviewsBySubmissionId.get(submission.id);
    return {
      ...submission,
      submitter: formatUser(submission.submittedBy),
      review: review ? { ...review, reviewer: formatUser(review.reviewedBy) } : null,
    };
  });
}

// ==========================================
// READ: TASK SUBMISSIONS
// ==========================================

export async function getTaskSubmissions(
  user,
  workspaceId,
  taskId,
  options = {}
) {
  requireAuthenticatedUser(user);

  await simulateRequest(options);

  return readInitializedTasks(
    user,
    workspaceId,
    () => {
      options.assertActive?.();

      const {
        workspace,
        membership,
        task,
        project,
        taskData,
        projectData,
        taskAssignments,
      } = getTaskSubmissionContext(
        user,
        workspaceId,
        taskId
      );

      const submissions =
        taskData.taskSubmissions.filter(
          (submission) =>
            canViewTaskSubmission(
              user,
              membership,
              task,
              project,
              submission,
              projectData.projectMembers,
              taskAssignments
            )
        );

      const visibleSubmissionIds = new Set(submissions.map(({ id }) => id));
      const reviews = taskData.taskReviews.filter(
        (review) => visibleSubmissionIds.has(review.submissionId)
      );
      const canReview = workspace.ownerId === user.id &&
        canManageTaskReviews(user, membership, task, project);

      return {
        taskId,

        canSubmit: canSubmitTask(
          user,
          membership,
          task,
          project,
          projectData.projectMembers,
          taskAssignments
        ),

        canReview,
        submissions: formatTaskSubmissions(sortTaskSubmissions(submissions), reviews)
          .map((submission) => ({
            ...submission,
            canReview: canReview &&
              submission.status === TASK_SUBMISSION_STATUS.SUBMITTED &&
              canReviewTaskSubmission(
                user, membership, task, project, submission,
                projectData.projectMembers, taskAssignments
              ),
          })),
      };
    }
  );
}

// ==========================================
// CREATE: TASK SUBMISSION
// ==========================================

export async function submitTask(
  user,
  workspaceId,
  taskId,
  input,
  options = {}
) {
  return performTaskMutation(
    user,
    options,
    async (save) => {
      const {
        membership,
        task,
        project,
        taskData,
        projectData,
        taskAssignments,
      } = getTaskSubmissionContext(
        user,
        workspaceId,
        taskId
      );

      if (
        !canSubmitTask(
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
          "Only assigned task members can submit work."
        );
      }

      let prepared;
      try {
        prepared = prepareTaskAttachments(input?.files ?? []);
      } catch (error) {
        throw taskMutationError("validation", error.message);
      }

      const validation = validateTaskSubmissionInput({
        notes: input?.notes,
        links: input?.links,
        attachments: prepared.attachments,
      });

      if (!validation.isValid) {
        const error = taskMutationError(
          "validation",
          Object.values(validation.errors)[0]
        );

        error.fieldErrors =
          validation.errors;

        throw error;
      }

      const submission = createTaskSubmission({
        task,
        userId: user.id,
        submissions: taskData.taskSubmissions,
        values: validation.values,
      });

      const updatedData = {
        ...taskData,

        taskSubmissions: [
          ...taskData.taskSubmissions,
          submission,
        ],
      };

      const [formattedSubmission] =
        formatTaskSubmissions([submission]);

      options.assertActive?.();

      await saveTaskAttachments(
        prepared.records.map((record) => ({
          ...record,
          workspaceId,
          projectId: task.projectId,
          taskId,
          submissionId: submission.id,
        }))
      );

      options.assertActive?.();
      requireAuthenticatedUser(user);

      const activity = createTaskActivity({
        task,
        actorId: user.id,
        type: TASK_ACTIVITY_TYPE.SUBMISSION_CREATED,
        createdAt: submission.submittedAt,
      });

      save(appendTaskActivities(updatedData, [activity]));

      return formattedSubmission;
    }
  );
}

export async function getTaskSubmissionAttachment(
  user,
  workspaceId,
  taskId,
  submissionId,
  attachmentId,
  options = {}
) {
  requireAuthenticatedUser(user);
  await simulateRequest(options);

  return readInitializedTasks(user, workspaceId, async () => {
    options.assertActive?.();

    const {
      membership,
      task,
      project,
      taskData,
      projectData,
      taskAssignments,
    } = getTaskSubmissionContext(user, workspaceId, taskId);

    const submission = taskData.taskSubmissions.find(
      (item) => item.id === submissionId && item.taskId === taskId
    );

    if (!canViewTaskSubmission(
      user,
      membership,
      task,
      project,
      submission,
      projectData.projectMembers,
      taskAssignments
    )) {
      throw taskMutationError("permission", "Attachment access is unavailable.");
    }

    const attachment = submission.attachments.find(
      (item) => item.id === attachmentId
    );

    if (!attachment) {
      throw taskMutationError("missing", "Attachment not found.");
    }

    const record = await getStoredTaskAttachment(attachmentId);

    options.assertActive?.();
    requireAuthenticatedUser(user);

    if (
      !record ||
      record.workspaceId !== workspaceId ||
      record.projectId !== task.projectId ||
      record.taskId !== taskId ||
      record.submissionId !== submissionId ||
      record.name !== attachment.name ||
      record.type !== attachment.type ||
      record.size !== attachment.size ||
      !(record.blob instanceof Blob) ||
      record.blob.size !== attachment.size ||
      record.blob.type !== attachment.type
    ) {
      throw taskMutationError("missing", "The attachment is missing or invalid.");
    }

    return { ...attachment, blob: record.blob };
  });
}

export async function cleanupTaskSubmissionAttachments() {
  return withWorkspaceProjectReadLock(async () => {
    const taskData = getTaskData();
    const referencedIds = new Set(
      taskData.taskSubmissions.flatMap(
        (submission) => submission.attachments.map((attachment) => attachment.id)
      )
    );

    const storedIds = await getStoredTaskAttachmentIds();
    const orphanIds = storedIds.filter((id) => !referencedIds.has(id));

    await deleteStoredTaskAttachments(orphanIds);
    return { removedCount: orphanIds.length };
  });
}

export async function reviewTaskSubmission(
  user,
  workspaceId,
  taskId,
  submissionId,
  input,
  options = {}
) {
  return performTaskMutation(user, options, (save) => {
    const { workspace, membership, task, project, taskData, projectData, taskAssignments } =
      getTaskSubmissionContext(user, workspaceId, taskId);

    if (workspace.ownerId !== user.id || !canManageTaskReviews(user, membership, task, project)) {
      throw taskMutationError("permission", "You do not have permission to review submissions.");
    }

    if (typeof submissionId !== "string" || !submissionId.trim()) {
      throw taskMutationError("validation", "Invalid submission.");
    }

    const submission = taskData.taskSubmissions.find(
      (item) => item.id === submissionId && item.workspaceId === workspaceId &&
        item.projectId === task.projectId && item.taskId === task.id
    );

    if (!submission) {
      throw taskMutationError("missing", "Submission not found.");
    }

    if (!canReviewTaskSubmission(
      user, membership, task, project, submission, projectData.projectMembers, taskAssignments
    )) {
      throw taskMutationError("permission", "You cannot review this submission.");
    }

    if (
      submission.status !== TASK_SUBMISSION_STATUS.SUBMITTED ||
      taskData.taskReviews.some((review) => review.submissionId === submission.id)
    ) {
      throw taskMutationError(
        "conflict",
        "This submission has already been reviewed. Refresh the submission history."
      );
    }

    const validation = validateTaskReviewInput(input);
    if (!validation.isValid) {
      const error = taskMutationError("validation", Object.values(validation.errors)[0]);
      error.fieldErrors = validation.errors;
      throw error;
    }

    const review = createTaskReview({ submission, userId: user.id, values: validation.values });
    const updatedData = applyTaskReview(taskData, review);
    const updatedSubmission = updatedData.taskSubmissions.find((item) => item.id === submission.id);
    const [formattedSubmission] = formatTaskSubmissions([updatedSubmission], [review]);
    const activity = createTaskActivity({
      task,
      actorId: user.id,
      type: TASK_ACTIVITY_TYPE.SUBMISSION_REVIEWED,
      createdAt: review.reviewedAt,
    });

    options.assertActive?.();
    requireAuthenticatedUser(user);
    save(appendTaskActivities(updatedData, [activity]));

    return { ...formattedSubmission, canReview: false };
  });
}
