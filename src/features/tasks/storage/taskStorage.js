import {
  mockTasks,
  mockTaskAssignments,
} from "../data/mockTasks";

import {
  validateTaskData,
  isValidTaskTimestamp,
} from "../utils/taskValidation";

import {
  validateTaskActivities,
} from "../utils/taskActivityValidation";

import {
  validateTaskSubmissions,
} from "../utils/taskSubmissionValidation";

import {
  validateTaskReviews,
} from "../utils/taskReviewValidation";

import {
  getProjectData,
  withWorkspaceProjectWriteLock,
} from "@/features/projects/storage/projectStorage";

export const TASK_STORAGE_KEY = "sthapna_task_data";

export const TASK_STORAGE_VERSION = 4;

// Browser environment validation

function ensureBrowserEnvironment() {
  if (typeof window === "undefined") {
    throw new Error(
      "Task storage is only available in the browser."
    );
  }
}

// Common validation helpers

function isNonEmptyString(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

// Task record validation

function isValidTaskRecord(task) {
  if (!isObject(task)) {
    return false;
  }

  if (
    !isNonEmptyString(task.id) ||
    !isNonEmptyString(task.workspaceId) ||
    !isNonEmptyString(task.projectId) ||
    !isNonEmptyString(task.createdBy)
  ) {
    return false;
  }

  if (
    typeof task.title !== "string" ||
    typeof task.description !== "string" ||
    typeof task.status !== "string" ||
    typeof task.priority !== "string"
  ) {
    return false;
  }

  if (
    task.startDate !== null &&
    typeof task.startDate !== "string"
  ) {
    return false;
  }

  if (
    task.dueDate !== null &&
    typeof task.dueDate !== "string"
  ) {
    return false;
  }

  if (
    !isValidTaskTimestamp(task.createdAt) ||
    !isValidTaskTimestamp(task.updatedAt)
  ) {
    return false;
  }

  const validation = validateTaskData(task);

  if (!validation.isValid) {
    return false;
  }

  return Object.entries(validation.values).every(
    ([key, value]) => task[key] === value
  );
}

// Assignment record validation

function isValidAssignmentRecord(assignment) {
  if (!isObject(assignment)) {
    return false;
  }

  return (
    isNonEmptyString(assignment.id) &&
    isNonEmptyString(assignment.taskId) &&
    isNonEmptyString(assignment.userId) &&
    isNonEmptyString(assignment.assignedBy) &&
    isValidTaskTimestamp(assignment.assignedAt)
  );
}

// Complete storage schema validation

export function validateTaskStorage(data) {
  if (
    !isObject(data) ||
    data.version !== TASK_STORAGE_VERSION ||
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.taskAssignments) ||
    !Array.isArray(data.taskActivities) ||
    !Array.isArray(data.taskSubmissions) ||
    !Array.isArray(data.taskReviews)
  ) {
    return false;
  }

  const taskIds = new Set();

  for (const task of data.tasks) {
    if (!isValidTaskRecord(task)) {
      return false;
    }

    if (taskIds.has(task.id)) {
      return false;
    }

    taskIds.add(task.id);
  }

  const assignmentIds = new Set();
  const assignmentPairs = new Set();

  for (const assignment of data.taskAssignments) {
    if (!isValidAssignmentRecord(assignment)) {
      return false;
    }

    if (assignmentIds.has(assignment.id)) {
      return false;
    }

    if (!taskIds.has(assignment.taskId)) {
      return false;
    }

    const assignmentKey = JSON.stringify([
      assignment.taskId,
      assignment.userId,
    ]);

    if (assignmentPairs.has(assignmentKey)) {
      return false;
    }

    assignmentIds.add(assignment.id);
    assignmentPairs.add(assignmentKey);
  }

  return (
    validateTaskActivities(
      data.taskActivities,
      data.tasks
    ) &&
    validateTaskSubmissions(
      data.taskSubmissions,
      data.tasks
    ) &&
    validateTaskReviews(
      data.taskReviews,
      data.taskSubmissions
    )
  );
}

// Storage migration

function migrateTaskData(data) {
  if (!isObject(data)) {
    throw new Error(
      "Stored task data has an invalid structure."
    );
  }

  // Version 1: Tasks and assignments.
  if (data.version === 1) {
    if (
      Object.hasOwn(data, "taskActivities") ||
      Object.hasOwn(data, "taskSubmissions") ||
      Object.hasOwn(data, "taskReviews")
    ) {
      throw new Error(
        "Unexpected legacy task data."
      );
    }

    return {
      ...data,
      version: TASK_STORAGE_VERSION,
      taskActivities: [],
      taskSubmissions: [],
      taskReviews: [],
    };
  }

  // Version 2: Task activity history.
  if (data.version === 2) {
    if (
      Object.hasOwn(data, "taskSubmissions") ||
      Object.hasOwn(data, "taskReviews")
    ) {
      throw new Error(
        "Unexpected legacy submission data."
      );
    }

    return {
      ...data,
      version: TASK_STORAGE_VERSION,
      taskSubmissions: [],
      taskReviews: [],
    };
  }

  // Version 3: Task submission system.
  if (data.version === 3) {
    if (Object.hasOwn(data, "taskReviews")) {
      throw new Error(
        "Unexpected legacy review data."
      );
    }

    return {
      ...data,
      version: TASK_STORAGE_VERSION,
      taskReviews: [],
    };
  }

  // Version 4: Task submission reviews.
  if (data.version === TASK_STORAGE_VERSION) {
    return data;
  }

  throw new Error(
    "Unsupported task storage version."
  );
}

// Initial task data

function createInitialTaskData() {
  const projectData = getProjectData({
    persistInitialData: false,
  });

  const projectsById = new Map(
    projectData.projects.map((project) => [
      project.id,
      project,
    ])
  );

  const tasks = mockTasks
    .filter((task) => {
      const project = projectsById.get(task.projectId);

      return (
        project &&
        project.workspaceId === task.workspaceId
      );
    })
    .map((task) => ({ ...task }));

  const tasksById = new Map(
    tasks.map((task) => [task.id, task])
  );

  const projectMemberships = new Set(
    projectData.projectMembers.map((member) =>
      JSON.stringify([
        member.projectId,
        member.userId,
      ])
    )
  );

  const taskAssignments = mockTaskAssignments
    .filter((assignment) => {
      const task = tasksById.get(assignment.taskId);

      if (!task) {
        return false;
      }

      return projectMemberships.has(
        JSON.stringify([
          task.projectId,
          assignment.userId,
        ])
      );
    })
    .map((assignment) => ({ ...assignment }));

  return {
    version: TASK_STORAGE_VERSION,
    tasks,
    taskAssignments,
    taskActivities: [],
    taskSubmissions: [],
    taskReviews: [],
  };
}

// Save task data

export function saveTaskData(data) {
  ensureBrowserEnvironment();

  if (!validateTaskStorage(data)) {
    throw new Error(
      "Invalid task storage data."
    );
  }

  try {
    window.localStorage.setItem(
      TASK_STORAGE_KEY,
      JSON.stringify(data)
    );
  } catch {
    throw new Error(
      "Unable to save task data. Please try again."
    );
  }

  return data;
}

// Read stored task data

function readStoredTaskData() {
  ensureBrowserEnvironment();

  let storedData;

  try {
    storedData = window.localStorage.getItem(
      TASK_STORAGE_KEY
    );
  } catch {
    throw new Error(
      "Unable to access task storage."
    );
  }

  if (storedData === null) {
    return null;
  }

  let parsedData;

  try {
    parsedData = JSON.parse(storedData);
  } catch {
    throw new Error(
      "Stored task data is corrupted."
    );
  }

  const migratedData = migrateTaskData(parsedData);

  if (!validateTaskStorage(migratedData)) {
    throw new Error(
      "Stored task data has an invalid structure."
    );
  }

  return {
    data: migratedData,
    needsMigration: parsedData.version !== TASK_STORAGE_VERSION,
  };
}

// Initialize task storage

export function isTaskStorageInitialized() {
  const stored = window.localStorage.getItem(TASK_STORAGE_KEY);
  return stored !== null && JSON.parse(stored)?.version === TASK_STORAGE_VERSION;
}

export async function initializeTaskStorage({
  beforeInitialize,
} = {}) {
  const stored = readStoredTaskData();

  if (stored && !stored.needsMigration) return stored.data;

  return withWorkspaceProjectWriteLock(() => {
    beforeInitialize?.();
    const current = readStoredTaskData();

    if (current && !current.needsMigration) return current.data;

    return saveTaskData(current?.data ?? createInitialTaskData());
  });
}

// Retrieve complete task storage

export function getTaskData() {
  return (
    readStoredTaskData()?.data ??
    createInitialTaskData()
  );
}

// Retrieve all tasks within a workspace

export function getStoredTasksByWorkspaceId(workspaceId) {
  const data = getTaskData();

  return data.tasks.filter(
    (task) => task.workspaceId === workspaceId
  );
}

// Retrieve all tasks within a project

export function getStoredTasksByProjectId(projectId) {
  const data = getTaskData();

  return data.tasks.filter(
    (task) => task.projectId === projectId
  );
}

// Retrieve a specific task

export function getStoredTaskById(taskId) {
  const data = getTaskData();

  return (
    data.tasks.find(
      (task) => task.id === taskId
    ) ?? null
  );
}

// Retrieve assignments for a specific task

export function getStoredTaskAssignments(taskId) {
  const data = getTaskData();

  return data.taskAssignments.filter(
    (assignment) => assignment.taskId === taskId
  );
}

// Retrieve assignments for a specific user

export function getStoredUserTaskAssignments(userId) {
  const data = getTaskData();

  return data.taskAssignments.filter(
    (assignment) => assignment.userId === userId
  );
}
