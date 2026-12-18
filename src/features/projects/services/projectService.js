
const REQUEST_DELAY = 1200;

function delay(ms = REQUEST_DELAY) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function simulateRequest(shouldFail = false) {
  await delay();

  if (shouldFail) {
    throw new Error(
      "Unable to complete the request. Please try again."
    );
  }
}

export async function createProject(
  workspaceId,
  projectData,
  options = {}
) {
  await simulateRequest(options.shouldFail);

  const newProject = {
    id: crypto.randomUUID(),
    workspaceId: workspaceId,
    name: projectData.name.trim(),
    description: (projectData.description ?? "").trim(),
    status: "Pending",
    progress: 0,
    members: [],
  };

  return newProject;
}

export async function updateProject(
  project,
  projectData,
  options = {}
) {
  await simulateRequest(options.shouldFail);

  const updatedProject = {
    ...project,
    name: projectData.name.trim(),
    description: (projectData.description ?? "").trim(),
  };

  return updatedProject;
}

export async function deleteProject(
  projectId,
  options = {}
) {
  await simulateRequest(options.shouldFail);

  return {
    success: true,
    projectId: projectId,
  };
}
