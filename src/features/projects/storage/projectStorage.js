import {
  mockProjects,
  mockProjectMembers,
} from "../data/mockProjects";

import { runCoordinatedStorageMutation, runCoordinatedStorageRead } from "./storageWriteCoordinator";

export const PROJECT_STORAGE_KEY =
  "sthapna_project_data";

export const WORKSPACE_PROJECT_CHANGE_EVENT = "sthapna-workspace-project-change";

export async function withWorkspaceProjectReadLock(operation) {
  if (typeof navigator === "undefined" || !navigator.locks) {
    throw new Error("Browser storage coordination is unavailable. Web Locks are required.");
  }

  return navigator.locks.request("sthapna-workspace-project-write", () =>
    runCoordinatedStorageRead(operation)
  );
}

const STORAGE_VERSION = 1;

// Serialize workspace and project read-modify-write operations across tabs.
export async function withWorkspaceProjectWriteLock(operation) {
  // Uncoordinated writes would invalidate the confirmed IndexedDB revision.
  if (typeof navigator === "undefined" || !navigator.locks) {
    throw new Error("Browser storage coordination is unavailable. Web Locks are required.");
  }

  const result = await navigator.locks.request("sthapna-workspace-project-write", () =>
    runCoordinatedStorageMutation(operation)
  );

  // Native storage events only reach other documents. Notify the current tab
  // after the entire mutation, including any workspace cleanup, succeeds.
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new Event(WORKSPACE_PROJECT_CHANGE_EVENT));
  }

  return result;
}

// Create independent copies of the initial mock data.

function createInitialProjectData() {
  return {
    version: STORAGE_VERSION,

    projects: mockProjects.map((project) => ({
      ...project,
    })),

    projectMembers: mockProjectMembers.map(
      (member) => ({
        ...member,
      })
    ),
  };
}

// Ensure storage is accessed only in the browser.

function ensureBrowserEnvironment() {
  if (typeof window === "undefined") {
    throw new Error(
      "Project storage is only available in the browser."
    );
  }
}

// Validate the basic storage structure.

function isValidProjectData(data) {
  if (
    !data ||
    typeof data !== "object" ||
    data.version !== STORAGE_VERSION ||
    !Array.isArray(data.projects) ||
    !Array.isArray(data.projectMembers)
  ) {
    return false;
  }

  const projectIds = new Set();
  const membershipIds = new Set();
  const assignments = new Set();

  for (const project of data.projects) {
    if (
      !project ||
      typeof project.id !== "string" ||
      !project.id.trim() ||
      typeof project.workspaceId !== "string" ||
      !project.workspaceId.trim() ||
      typeof project.name !== "string" ||
      !project.name.trim() ||
      projectIds.has(project.id)
    ) {
      return false;
    }

    projectIds.add(project.id);
  }

  for (const member of data.projectMembers) {
    if (
      !member ||
      typeof member.id !== "string" ||
      !member.id.trim() ||
      typeof member.projectId !== "string" ||
      typeof member.userId !== "string" ||
      !member.userId.trim() ||
      membershipIds.has(member.id) ||
      !projectIds.has(member.projectId)
    ) {
      return false;
    }

    const assignmentKey = JSON.stringify([
      member.projectId,
      member.userId,
    ]);

    if (assignments.has(assignmentKey)) {
      return false;
    }

    membershipIds.add(member.id);
    assignments.add(assignmentKey);
  }

  return true;
}

// Save project data to localStorage.

export function saveProjectData(data) {
  ensureBrowserEnvironment();

  if (!isValidProjectData(data)) {
    throw new Error(
      "Invalid project data. Unable to save changes."
    );
  }

  try {
    window.localStorage.setItem(
      PROJECT_STORAGE_KEY,
      JSON.stringify(data)
    );
  } catch {
    throw new Error(
      "Unable to save project data. Please try again."
    );
  }

  return data;
}

// Initialize storage when no project data exists.

export function initializeProjectStorage({ persistInitialData = true } = {}) {
  ensureBrowserEnvironment();

  let storedData;

  try {
    storedData = window.localStorage.getItem(
      PROJECT_STORAGE_KEY
    );
  } catch {
    throw new Error(
      "Unable to access project storage."
    );
  }

  if (storedData !== null) {
    return parseProjectData(storedData);
  }

  const initialData = createInitialProjectData();

  return persistInitialData ? saveProjectData(initialData) : initialData;
}

// Convert stored JSON into validated project data.

function parseProjectData(storedData) {
  let data;

  try {
    data = JSON.parse(storedData);
  } catch {
    throw new Error(
      "Stored project data is corrupted."
    );
  }

  if (!isValidProjectData(data)) {
    throw new Error(
      "Stored project data has an invalid structure or version."
    );
  }

  return data;
}

// Retrieve the current project data.

export function getProjectData(options) {
  return initializeProjectStorage(options);
}

// Async service reads initialize under the mutation lock. Synchronous reads
// can display the seed independently without racing a writer.
export async function initializeProjectStorageIfNeeded(beforeInitialize) {
  ensureBrowserEnvironment();
  if (window.localStorage.getItem(PROJECT_STORAGE_KEY) !== null) return;

  await withWorkspaceProjectWriteLock(() => {
    beforeInitialize?.();
    return initializeProjectStorage();
  });
}

// Retrieve projects belonging to a workspace.

export function getStoredProjectsByWorkspaceId(
  workspaceId
) {
  const { projects } = getProjectData({ persistInitialData: false });

  return projects.filter(
    (project) =>
      project.workspaceId === workspaceId
  );
}

// Retrieve an individual project.

export function getStoredProjectById(projectId) {
  const { projects } = getProjectData({ persistInitialData: false });

  return (
    projects.find(
      (project) => project.id === projectId
    ) ?? null
  );
}

// Retrieve memberships belonging to a project.

export function getStoredProjectMembers(projectId) {
  const { projectMembers } = getProjectData({ persistInitialData: false });

  return projectMembers.filter(
    (member) => member.projectId === projectId
  );
}

// Retrieve project memberships belonging to a user.

export function getStoredUserProjectMemberships(
  userId
) {
  const { projectMembers } = getProjectData({ persistInitialData: false });

  return projectMembers.filter(
    (member) => member.userId === userId
  );
}
