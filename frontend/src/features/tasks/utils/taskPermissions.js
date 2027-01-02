
import {
  isValidWorkspaceMembership,
  canManageProjects,
  canViewProject,
} from "@/features/projects/utils/projectPermissions";

// Check whether a task belongs to the specified project.

export function isTaskInProject(task, project) {
  return Boolean(
    task?.id &&
    project?.id &&
    task.projectId === project.id &&
    task.workspaceId === project.workspaceId
  );
}

// Check whether a user is assigned to a task.

export function isTaskAssignee(
  userId,
  taskId,
  taskAssignments = []
) {
  if (!userId || !taskId) {
    return false;
  }

  return taskAssignments.some(
    (assignment) =>
      assignment.taskId === taskId &&
      assignment.userId === userId
  );
}

// Check whether a user can manage workspace tasks.

export function canManageTasks(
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

// Check whether a user can create a task.

export function canCreateTask(
  user,
  membership,
  project
) {
  if (!project?.id) {
    return false;
  }

  return canManageTasks(
    user,
    membership,
    project.workspaceId
  );
}

// Check whether a user can view a task.

export function canViewTask(
  user,
  membership,
  task,
  project,
  projectMembers = [],
  taskAssignments = []
) {
  if (!isTaskInProject(task, project)) {
    return false;
  }

  if (
    !isValidWorkspaceMembership(
      user,
      membership,
      task.workspaceId
    )
  ) {
    return false;
  }

  if (
    !canViewProject(
      user,
      membership,
      project,
      projectMembers
    )
  ) {
    return false;
  }

  // Teacher workspace owners can view all tasks.
  if (
    canManageTasks(
      user,
      membership,
      task.workspaceId
    )
  ) {
    return true;
  }

  // Regular members can view assigned tasks only.
  return isTaskAssignee(
    user.id,
    task.id,
    taskAssignments
  );
}

// Check whether a user can edit task information.

export function canEditTask(
  user,
  membership,
  task,
  project
) {
  return Boolean(
    isTaskInProject(task, project) &&
    canManageTasks(
      user,
      membership,
      task.workspaceId
    )
  );
}

// Check whether a user can delete a task.

export function canDeleteTask(
  user,
  membership,
  task,
  project
) {
  return canEditTask(
    user,
    membership,
    task,
    project
  );
}

// Check whether a user can manage task assignments.

export function canManageTaskMembers(
  user,
  membership,
  task,
  project
) {
  return canEditTask(
    user,
    membership,
    task,
    project
  );
}

// Check whether a user can update task status.

export function canUpdateTaskStatus(
  user,
  membership,
  task,
  project,
  projectMembers = [],
  taskAssignments = []
) {
  return canViewTask(
    user,
    membership,
    task,
    project,
    projectMembers,
    taskAssignments
  );
}

// Check whether a workspace member is eligible
// to be assigned to a task.

export function isEligibleTaskAssignee(
  targetUserId,
  project,
  workspaceMemberships = [],
  projectMembers = []
) {
  if (
    !targetUserId ||
    !project?.id ||
    !project?.workspaceId
  ) {
    return false;
  }

  const isWorkspaceMember =
    workspaceMemberships.some(
      (membership) =>
        membership.userId === targetUserId &&
        membership.workspaceId === project.workspaceId &&
        membership.role === "member"
    );

  if (!isWorkspaceMember) {
    return false;
  }

  return projectMembers.some(
    (member) =>
      member.projectId === project.id &&
      member.userId === targetUserId
  );
}
// Check whether a member can submit work.

export function canSubmitTask(
  user,
  membership,
  task,
  project,
  projectMembers = [],
  taskAssignments = []
) {
  return (
    canViewTask(
      user,
      membership,
      task,
      project,
      projectMembers,
      taskAssignments
    ) &&
    membership.role === "member" &&
    isTaskAssignee(
      user.id,
      task.id,
      taskAssignments
    )
  );
}

// Check whether a user can view a submission.

export function canViewTaskSubmission(
  user,
  membership,
  task,
  project,
  submission,
  projectMembers = [],
  taskAssignments = []
) {
  if (
    !submission ||
    submission.taskId !== task?.id ||
    submission.projectId !== task?.projectId ||
    submission.workspaceId !== task?.workspaceId
  ) {
    return false;
  }

  if (
    !canViewTask(
      user,
      membership,
      task,
      project,
      projectMembers,
      taskAssignments
    )
  ) {
    return false;
  }

  return (
    canManageTasks(
      user,
      membership,
      task.workspaceId
    ) ||
    submission.submittedBy === user.id
  );
}

export function canManageTaskReviews(user, membership, task, project) {
  return (
    isTaskInProject(task, project) &&
    canManageTasks(user, membership, task.workspaceId)
  );
}

export function canReviewTaskSubmission(
  user,
  membership,
  task,
  project,
  submission,
  projectMembers = [],
  taskAssignments = []
) {
  return (
    canManageTaskReviews(user, membership, task, project) &&
    canViewTaskSubmission(
      user, membership, task, project, submission, projectMembers, taskAssignments
    ) &&
    submission.submittedBy !== user.id
  );
}
