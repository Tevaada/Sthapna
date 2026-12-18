
"use client";

import { useState, useRef } from "react";
import { Plus } from "lucide-react";

import Button from "@/components/ui/Button";

import {
  Modal,
  ConfirmDialog,
} from "@/components/ui/overlay";

import {
  useToast,
} from "@/components/ui/feedback/ToastProvider";

import {
  createProject,
  updateProject,
  deleteProject,
} from "@/features/projects/services/projectService";

import ProjectForm from "./ProjectForm";
import ProjectList from "./ProjectList";

export default function ProjectManager({
  workspaceId,
  initialProjects = [],
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [dialog, setDialog] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const processingRef = useRef(false);

  const { showToast } = useToast();

  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId
  );

  function resetDialog() {
    setDialog(null);
    setSelectedProjectId(null);
  }

  function closeDialog() {
    if (processingRef.current) {
      return;
    }

    resetDialog();
  }

  function openCreateModal() {
    if (processingRef.current) {
      return;
    }

    setSelectedProjectId(null);
    setDialog("create");
  }

  function openEditModal(projectId) {
    if (processingRef.current) {
      return;
    }

    setSelectedProjectId(projectId);
    setDialog("edit");
  }

  function openDeleteDialog(projectId) {
    if (processingRef.current) {
      return;
    }

    setSelectedProjectId(projectId);
    setDialog("delete");
  }

  async function runOperation(operation) {
    if (processingRef.current) {
      throw new Error(
        "Another operation is currently in progress."
      );
    }

    processingRef.current = true;
    setIsProcessing(true);

    try {
      return await operation();

    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  }

  async function handleCreateProject(projectData) {
    const newProject = await runOperation(() =>
      createProject(workspaceId, projectData)
    );

    setProjects((previousProjects) => [
      ...previousProjects,
      newProject,
    ]);

    resetDialog();

    showToast({
      type: "success",
      title: "Project created",
      description: `${newProject.name} has been created successfully.`,
    });
  }

  async function handleUpdateProject(projectData) {
    if (!selectedProject) {
      throw new Error("Project could not be found.");
    }

    const updatedProject = await runOperation(() =>
      updateProject(selectedProject, projectData)
    );

    setProjects((previousProjects) =>
      previousProjects.map((project) =>
        project.id === updatedProject.id
          ? updatedProject
          : project
      )
    );

    resetDialog();

    showToast({
      type: "success",
      title: "Project updated",
      description: "Your project changes have been saved.",
    });
  }

  async function handleDeleteProject() {
    if (!selectedProject) {
      throw new Error("Project could not be found.");
    }

    const projectId = selectedProject.id;
    const projectName = selectedProject.name;

    const result = await runOperation(async () => {
      const response = await deleteProject(projectId);

      if (!response.success) {
        throw new Error(
          "Unable to delete the project. Please try again."
        );
      }

      return response;
    });

    setProjects((previousProjects) =>
      previousProjects.filter(
        (project) => project.id !== result.projectId
      )
    );

    showToast({
      type: "success",
      title: "Project deleted",
      description: `${projectName} has been removed.`,
    });
  }

  return (
    <div className="min-w-0">
      {/* Project toolbar */}

      <div
        className="
          flex flex-col gap-3
          @lg:flex-row @lg:items-center @lg:justify-between
        "
      >
        <p className="text-sm text-muted">
          Create and manage projects in your workspace.
        </p>

        <Button
          icon={Plus}
          onClick={openCreateModal}
          disabled={isProcessing}
          className="w-full @lg:w-auto"
        >
          Create Project
        </Button>
      </div>

      {/* Project list */}

      <ProjectList
        projects={projects}
        onCreate={openCreateModal}
        onEdit={openEditModal}
        onDelete={openDeleteDialog}
      />

      {/* Create project modal */}

      <Modal
        open={dialog === "create"}
        onClose={closeDialog}
        dismissalLocked={isProcessing}
        title="Create Project"
        description="Create a new project in your workspace."
        size="lg"
      >
        {dialog === "create" && (
          <ProjectForm
            mode="create"
            onSubmit={handleCreateProject}
            onCancel={closeDialog}
          />
        )}
      </Modal>

      {/* Edit project modal */}

      <Modal
        open={
          dialog === "edit" &&
          Boolean(selectedProject)
        }
        onClose={closeDialog}
        dismissalLocked={isProcessing}
        title="Edit Project"
        description="Update your project information."
        size="lg"
      >
        {dialog === "edit" && selectedProject && (
          <ProjectForm
            key={selectedProject.id}
            mode="edit"
            initialValues={selectedProject}
            onSubmit={handleUpdateProject}
            onCancel={closeDialog}
          />
        )}
      </Modal>

      {/* Delete confirmation */}

      <ConfirmDialog
        open={dialog === "delete"}
        onClose={closeDialog}
        onConfirm={handleDeleteProject}
        title="Delete Project?"
        description={`Are you sure you want to delete "${
          selectedProject?.name ?? "this project"
        }"? This action cannot be undone.`}
        confirmText="Delete Project"
        variant="danger"
      />
    </div>
  );
}
