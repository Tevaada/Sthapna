export function isValidWorkspaceMembership(
  user,
  membership,
  workspaceId
) {
  return Boolean(
    user?.id &&
    workspaceId &&
    membership?.userId === user.id &&
    membership?.workspaceId === workspaceId &&
    ["owner", "member"].includes(membership.role)
  );
}

export function canManageProjects(
  user,
  membership,
  workspaceId
) {
  return Boolean(
    isValidWorkspaceMembership(
      user,
      membership,
      workspaceId
    ) &&
    user.role === "teacher" &&
    membership.role === "owner"
  );
}

export function canCreateProject(
  user,
  membership,
  workspaceId
) {
  return canManageProjects(
    user,
    membership,
    workspaceId
  );
}

export function canViewProject(
  user,
  membership,
  project,
  projectMembers = []
) {
  if (
    !project ||
    !isValidWorkspaceMembership(
      user,
      membership,
      project.workspaceId
    )
  ) {
    return false;
  }

  if (
    canManageProjects(
      user,
      membership,
      project.workspaceId
    )
  ) {
    return true;
  }

  return projectMembers.some(
    (member) =>
      member.projectId === project.id &&
      member.userId === user.id
  );
}

export function canEditProject(
  user,
  membership,
  project
) {
  return Boolean(
    project &&
    canManageProjects(
      user,
      membership,
      project.workspaceId
    )
  );
}

export function canDeleteProject(
  user,
  membership,
  project
) {
  return canEditProject(
    user,
    membership,
    project
  );
}

export function canManageProjectMembers(
  user,
  membership,
  project
) {
  return canEditProject(
    user,
    membership,
    project
  );
}