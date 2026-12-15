"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import Button from "@/components/ui/Button";

import {
  Modal,
  ConfirmDialog,
} from "@/components/ui/overlay";

import ProjectForm from "./ProjectForm";
import ProjectList from "./ProjectList";

export default function ProjectManager({
  workspaceId,
  initialProjects = [],
}) {
  const [projects, setProjects] =
    useState(initialProjects);

  const [dialog, setDialog] =
    useState(null);

  const [selectedProjectId, setSelectedProjectId] =
    useState(null);

  const [message, setMessage] =
    useState("");

  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId
  );

  function closeDialog() {
    setDialog(null);
    setSelectedProjectId(null);
  }

  function openCreateModal() {
    setSelectedProjectId(null);
    setMessage("");
    setDialog("create");
  }

  function openEditModal(projectId) {
    setSelectedProjectId(projectId);
    setMessage("");
    setDialog("edit");
  }

  function openDeleteDialog(projectId) {
    setSelectedProjectId(projectId);
    setMessage("");
    setDialog("delete");
  }

  // CREATE

  function handleCreateProject(projectData) {
    const newProject = {
      ...projectData,
      id: crypto.randomUUID(),
      workspaceId,
      status: "Pending",
      progress: 0,
      members: [],
    };

    setProjects((previousProjects) => [
      ...previousProjects,
      newProject,
    ]);

    setMessage("Project created successfully.");

    closeDialog();
  }

  // UPDATE

  function handleUpdateProject(projectData) {
    if (!selectedProject) return;

    setProjects((previousProjects) =>
      previousProjects.map((project) =>
        project.id === selectedProjectId
          ? {
              ...project,
              name: projectData.name,
              description: projectData.description,
            }
          : project
      )
    );

    setMessage("Project updated successfully.");

    closeDialog();
  }

  // DELETE

  function handleDeleteProject() {
    if (!selectedProject) {
      throw new Error("Project not found.");
    }

    setProjects((previousProjects) =>
      previousProjects.filter(
        (project) => project.id !== selectedProjectId
      )
    );

    setMessage("Project deleted successfully.");
  }

  return (
    <div className="min-w-0">

      {/* Responsive Project Toolbar */}

      <div
        className="
          flex flex-col gap-3
          @lg:flex-row
          @lg:items-center
          @lg:justify-between
        "
      >
        <p className="text-sm text-muted">
          Organize and manage your projects.
        </p>

        <Button
          icon={Plus}
          onClick={openCreateModal}
          className="w-full @lg:w-auto"
        >
          New Project
        </Button>

      </div>

      {/* Action Feedback */}

      {message && (
        <div
          role="status"
          className="mt-4 rounded-lg bg-success-soft p-4 text-sm text-success"
        >
          {message}
        </div>
      )}

      {/* Project Collection */}

      <ProjectList
        projects={projects}
        onCreate={openCreateModal}
        onEdit={openEditModal}
        onDelete={openDeleteDialog}
      />

      {/* Create Project Modal */}

      <Modal
        open={dialog === "create"}
        onClose={closeDialog}
        title="Create Project"
        description="Provide information about your new project."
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

      {/* Edit Project Modal */}

      <Modal
        open={
          dialog === "edit" &&
          Boolean(selectedProject)
        }
        onClose={closeDialog}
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

      {/* Delete Confirmation */}

      <ConfirmDialog
        open={dialog === "delete"}
        onClose={closeDialog}
        onConfirm={handleDeleteProject}
        title="Delete Project?"
        description={`Are you sure you want to delete "${selectedProject?.name ?? "this project"}"?`}
        confirmText="Delete Project"
        variant="danger"
      />

    </div>
  );
}