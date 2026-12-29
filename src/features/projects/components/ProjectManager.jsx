"use client";

import {
  useState,
  useRef,
} from "react";

import {
  Plus,
  LoaderCircle,
  CircleAlert,
  RefreshCw,
} from "lucide-react";

import { useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

import {
  Modal,
  ConfirmDialog,
} from "@/components/ui/overlay";

import { useToast } from "@/components/ui/feedback/ToastProvider";

import { useAuth } from "@/features/auth/context/AuthProvider";

import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";

import { useProjects } from "../context/ProjectProvider";

import { canManageProjects } from "../utils/projectPermissions";

import ProjectList from "./ProjectList";
import ProjectForm from "./ProjectForm";
import ProjectMembersModal from "./ProjectMembersModal";
import ViewToggle from "@/components/ui/ViewToggle";
import Input from "@/components/ui/form/Input";

export default function ProjectManager() {
  const { user } = useAuth();

  const { getWorkspaceById } = useWorkspaces();

  const {
    workspaceId,
    projects,
    isLoading,
    error,
    refreshProjects,
    getProjectById,
    createProject,
    updateProject,
    deleteProject,
  } = useProjects();

  const { showToast } = useToast();

  const workspaceResult =
    getWorkspaceById(workspaceId);

  const membership =
    workspaceResult?.membership;

  const isManager = canManageProjects(
    user,
    membership,
    workspaceId
  );

  const [dialog, setDialog] = useState(null);
  const [search, setSearch] = useState("");
  const [view, setView] = useState("grid");

  const [selectedProjectId, setSelectedProjectId] =
    useState(null);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const processingRef = useRef(false);

  const selectedProject = selectedProjectId
    ? getProjectById(selectedProjectId)
    : null;

  const canUseActions =
    isManager &&
    !isLoading &&
    !error &&
    !isProcessing;

  // Reset dialog state.

  function resetDialog() {
    setDialog(null);
    setSelectedProjectId(null);
  }

  // Close the current dialog.

  function closeDialog() {
    if (processingRef.current) {
      return;
    }

    resetDialog();
  }

  // Open the create project modal.

  function openCreateModal() {
    if (
      !canUseActions ||
      processingRef.current
    ) {
      return;
    }

    setSelectedProjectId(null);
    setDialog("create");
  }

  // Open the edit project modal.

  function openEditModal(projectId) {
    if (
      !canUseActions ||
      processingRef.current ||
      !getProjectById(projectId)
    ) {
      return;
    }

    setSelectedProjectId(projectId);
    setDialog("edit");
  }

  // Open the delete confirmation dialog.

  function openDeleteModal(projectId) {
    if (
      !canUseActions ||
      processingRef.current ||
      !getProjectById(projectId)
    ) {
      return;
    }

    setSelectedProjectId(projectId);
    setDialog("delete");
  }

  // Open the project members modal.

  function openMembersModal(projectId) {
    if (
      !canUseActions ||
      processingRef.current ||
      !getProjectById(projectId)
    ) {
      return;
    }

    setSelectedProjectId(projectId);
    setDialog("members");
  }

  // Prevent overlapping project operations.

  async function runOperation(operation) {
    if (!isManager) {
      throw new Error(
        "You do not have permission to manage projects."
      );
    }

    if (processingRef.current) {
      throw new Error(
        "Another operation is already in progress."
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

  // Create project.

  async function handleCreateProject(projectData) {
    const project = await runOperation(() =>
      createProject(projectData)
    );

    resetDialog();

    showToast({
      type: "success",
      title: "Project created",
      description:
        `${project.name} was created successfully.`,
    });

    return project;
  }

  // Update project.

  async function handleUpdateProject(projectData) {
    if (!selectedProject) {
      throw new Error(
        "The selected project is no longer available."
      );
    }

    const project = await runOperation(() =>
      updateProject(
        selectedProject.id,
        projectData
      )
    );

    resetDialog();

    showToast({
      type: "success",
      title: "Project updated",
      description:
        `${project.name} was updated successfully.`,
    });

    return project;
  }

  // Delete project.

  async function handleDeleteProject() {
    if (!selectedProject) {
      throw new Error(
        "The selected project is no longer available."
      );
    }

    const projectId = selectedProject.id;
    const projectName = selectedProject.name;

    const result = await runOperation(() =>
      deleteProject(projectId)
    );

    if (!result?.success) {
      throw new Error(
        "Unable to delete the project."
      );
    }

    resetDialog();

    showToast({
      type: "success",
      title: "Project deleted",
      description:
        `${projectName} was deleted successfully.`,
    });

    return result;
  }

  const requestedProject = useSearchParams().get("project");
  const projectFilter = projects.some(({ id }) => id === requestedProject) ? requestedProject : null;
  const query = search.trim().toLowerCase();
  const visibleProjects = projects.filter((project) =>
    (!projectFilter || project.id === projectFilter) &&
    [project.name, project.description].some((text) => text?.toLowerCase().includes(query))
  );

  return (
    <>
      {/* Project toolbar */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Input
          type="search"
          aria-label="Search projects"
          placeholder="Search projects..."
          className="max-w-sm"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <ViewToggle label="Project view" value={view} onChange={setView} />

        {isManager && (
          <Button
            icon={Plus}
            disabled={!canUseActions}
            onClick={openCreateModal}
          >
            Create Project
          </Button>
        )}
      </div>

      {/* Loading state */}

      {isLoading && projects.length === 0 ? (
        <Card className="mt-8 p-card">
          <div
            role="status"
            className="flex flex-col items-center justify-center gap-3 py-10"
          >
            <LoaderCircle
              size={28}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-muted">
              Loading projects...
            </p>
          </div>
        </Card>
      ) : error ? (
        /* Error state */

        <Card className="mt-8 p-card">
          <div
            role="alert"
            className="flex flex-col items-center gap-3 py-8 text-center"
          >
            <CircleAlert
              size={28}
              className="text-danger"
            />

            <h3 className="font-semibold text-foreground">
              Unable to load projects
            </h3>

            <p className="text-sm text-muted">
              {error}
            </p>

            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={refreshProjects}
            >
              Try Again
            </Button>
          </div>
        </Card>
      ) : (
        /* Project list */

        <ProjectList
          projects={visibleProjects}
          workspaceId={workspaceId}
          view={view}
          isFiltering={Boolean(query)}
          isManager={isManager}
          onCreate={
            canUseActions
              ? openCreateModal
              : undefined
          }
          onEdit={
            canUseActions
              ? openEditModal
              : undefined
          }
          onDelete={
            canUseActions
              ? openDeleteModal
              : undefined
          }
          onManageMembers={
            canUseActions
              ? openMembersModal
              : undefined
          }
        />
      )}

      {/* Manager-only dialogs */}

      {isManager && (
        <>
          {/* Create project */}

          <Modal
            open={dialog === "create"}
            onClose={closeDialog}
            title="Create Project"
            description="Create a new project in this workspace."
            dismissalLocked={isProcessing}
          >
            {dialog === "create" && (
              <ProjectForm
                mode="create"
                onSubmit={handleCreateProject}
                onCancel={closeDialog}
              />
            )}
          </Modal>

          {/* Edit project */}

          <Modal
            open={
              dialog === "edit" &&
              Boolean(selectedProject)
            }
            onClose={closeDialog}
            title="Edit Project"
            description="Update the project information."
            dismissalLocked={isProcessing}
          >
            {dialog === "edit" &&
              selectedProject && (
                <ProjectForm
                  key={selectedProject.id}
                  mode="edit"
                  initialValues={selectedProject}
                  onSubmit={handleUpdateProject}
                  onCancel={closeDialog}
                />
              )}
          </Modal>

          {/* Delete project */}

          <ConfirmDialog
            open={
              dialog === "delete" &&
              (
                Boolean(selectedProject) ||
                isProcessing
              )
            }
            onClose={closeDialog}
            onConfirm={handleDeleteProject}
            title="Delete Project?"
            description={
              selectedProject
                ? `Are you sure you want to delete "${selectedProject.name}"? This action cannot be undone.`
                : "This action cannot be undone."
            }
            confirmText="Delete Project"
            variant="danger"
          />

          {/* Manage project members */}

          {dialog === "members" &&
            selectedProject && (
              <ProjectMembersModal
                key={selectedProject.id}
                open
                project={selectedProject}
                onClose={closeDialog}
              />
            )}
        </>
      )}
    </>
  );
}
