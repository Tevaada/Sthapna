// Account-level permissions

export function canCreateWorkspace(user) {
  return Boolean(
    user?.id && user.role === "teacher"
  );
}

// Workspace role checks

export function isWorkspaceMember(membership) {
  return Boolean(
    membership &&
      ["owner", "member"].includes(membership.role)
  );
}

export function isWorkspaceOwner(membership) {
  return Boolean(
    membership?.role === "owner"
  );
}

// Workspace access

export function canAccessWorkspace(membership) {
  return isWorkspaceMember(membership);
}

// Owner permissions

export function canEditWorkspace(membership) {
  return isWorkspaceOwner(membership);
}

export function canDeleteWorkspace(membership) {
  return isWorkspaceOwner(membership);
}

export function canInviteMembers(membership) {
  return isWorkspaceOwner(membership);
}

export function canManageMembers(membership) {
  return isWorkspaceOwner(membership);
}

// Member permissions

export function canLeaveWorkspace(membership) {
  return Boolean(
    membership?.role === "member"
  );
}

// Membership management

export function canRemoveMember(
  currentMembership,
  targetMembership
) {
  return Boolean(
    isWorkspaceOwner(currentMembership) &&
      targetMembership?.role === "member" &&
      currentMembership.workspaceId ===
        targetMembership.workspaceId &&
      currentMembership.userId !==
        targetMembership.userId
  );
}