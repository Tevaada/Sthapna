"use client";

import { useState } from "react";

import ProjectForm from "./ProjectForm";

import ProjectList from "./ProjectList";

export default function ProjectManager({
  workspaceId,
  initialProjects = [],
}) {
  const [projects, setProjects] =
    useState(initialProjects);

  function addProject(project) {
    const newProject = {
      ...project,
      id: crypto.randomUUID(),
      workspaceId: workspaceId,
      progress: 0,
      members: [],
    };

    setProjects((previousProjects) => [
      ...previousProjects,
      newProject,
    ]);
  }

  return (
    <div>

      <ProjectForm
        onAddProject={addProject}
      />

      <ProjectList
        projects={projects}
      />

    </div>
  );
}