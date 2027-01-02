import {
  getProjectData,
  saveProjectData,
} from "../storage/projectStorage";

// Remove a user's project assignments
// within a specific workspace.

export function removeWorkspaceProjectAssignments(
  workspaceId,
  userId
) {
  const data = getProjectData();

  const workspaceProjectIds = new Set(
    data.projects
      .filter(
        (project) =>
          project.workspaceId === workspaceId
      )
      .map((project) => project.id)
  );

  const projectMembers = data.projectMembers.filter(
    (member) =>
      !(
        workspaceProjectIds.has(member.projectId) &&
        member.userId === userId
      )
  );

  const removedCount =
    data.projectMembers.length -
    projectMembers.length;

  if (removedCount === 0) {
    return {
      success: true,
      removedCount: 0,
    };
  }

  saveProjectData({
    ...data,
    projectMembers,
  });

  return {
    success: true,
    removedCount,
  };
}

// Remove all projects and project assignments
// belonging to a deleted workspace.

export function removeWorkspaceProjects(
  workspaceId
) {
  const data = getProjectData();

  const workspaceProjectIds = new Set(
    data.projects
      .filter(
        (project) =>
          project.workspaceId === workspaceId
      )
      .map((project) => project.id)
  );

  if (workspaceProjectIds.size === 0) {
    return {
      success: true,
      removedCount: 0,
    };
  }

  const projects = data.projects.filter(
    (project) =>
      !workspaceProjectIds.has(project.id)
  );

  const projectMembers = data.projectMembers.filter(
    (member) =>
      !workspaceProjectIds.has(member.projectId)
  );

  saveProjectData({
    ...data,
    projects,
    projectMembers,
  });

  return {
    success: true,
    removedCount: workspaceProjectIds.size,
  };
}