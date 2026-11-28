"use client";

import { useState } from "react";

import ProjectForm from "@/components/projects/ProjectForm";
import ProjectList from "@/components/projects/ProjectList";

export default function ProjectManager({
  workspaceId,
  initialProjects
}) {

  const [projects, setProjects] = useState(initialProjects);

  function addProject(project) {

    const newProject = {
      ...project,
      id: crypto.randomUUID(),
      workspaceId: workspaceId
    };

    setProjects(previousProjects => [
      ...previousProjects,
      newProject
    ]);
  }

  return (
    <div>

      <ProjectForm onAddProject={addProject} />

      <ProjectList projects={projects} />

    </div>
  );
}