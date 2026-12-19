import { mockWorkspaces } from "../data/mockWorkspaces";

import { mockWorkspaceMembers } from "../data/mockWorkspaceMembers";

const STORAGE_KEY = "sthapna_workspace_data";

// Create initial workspace data.

function getInitialData() {
  return {
    workspaces: mockWorkspaces.map(
      (workspace) => ({ ...workspace })
    ),

    memberships: mockWorkspaceMembers.map(
      (membership) => ({ ...membership })
    ),
  };
}

// Read workspace data.

export function readWorkspaceData() {
  try {
    const storedData = localStorage.getItem(
      STORAGE_KEY
    );

    if (!storedData) {
      return getInitialData();
    }

    const data = JSON.parse(storedData);

    if (
      !Array.isArray(data?.workspaces) ||
      !Array.isArray(data?.memberships)
    ) {
      throw new Error("Invalid workspace data.");
    }

    return data;
  } catch {
    throw new Error(
      "Unable to load workspace data. Please check your browser storage."
    );
  }
}

// Save workspace data.

export function saveWorkspaceData(data) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(data)
    );
  } catch {
    throw new Error(
      "Unable to save workspace data. Please try again."
    );
  }
}