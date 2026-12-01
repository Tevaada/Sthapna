"use client";

import { useState } from "react";

import {
  Trash2,
  LogOut,
  Send,
  RefreshCw,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";

import Button from "@/components/ui/Button";

import Card, {
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/Card";

import {
  ConfirmDialog,
} from "@/components/ui/overlay";

const initialProjects = [
  {
    id: 1,
    name: "Sthapna Platform",
  },
  {
    id: 2,
    name: "Database System",
  },
];

function delay(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export default function ConfirmationShowcasePage() {
  const [projects, setProjects] =
    useState(initialProjects);

  const [selectedProject, setSelectedProject] =
    useState(null);

  const [dialogType, setDialogType] =
    useState(null);

  const [message, setMessage] =
    useState("");

  const [simulateFailure, setSimulateFailure] =
    useState(false);

  function openDeleteDialog(project) {
    setSelectedProject(project);

    setMessage("");

    setDialogType("delete");
  }

  function closeDialog() {
    setDialogType(null);

    setSelectedProject(null);
  }

  async function handleDelete() {
    if (!selectedProject) return;

    // Simulate a backend request.

    await delay(1500);

    if (simulateFailure) {
      throw new Error(
        "Simulated deletion failure"
      );
    }

    setProjects((previousProjects) =>
      previousProjects.filter(
        (project) =>
          project.id !== selectedProject.id
      )
    );

    setMessage(
      `${selectedProject.name} was deleted successfully.`
    );
  }

  async function handleSubmit() {
    await delay(1500);

    setMessage(
      "Sample project submitted successfully."
    );
  }

  async function handleLeave() {
    await delay(1500);

    setMessage(
      "Sample workspace left successfully."
    );
  }

  function resetDemo() {
    setProjects(initialProjects);

    setMessage("");

    setSimulateFailure(false);
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-page">

      <PageHeader
        title="Confirmation Dialog"
        description="Test confirmation actions, loading states and error handling."
      />

      <div className="space-y-6">

        {/* Delete Confirmation */}

        <Card>

          <CardHeader>

            <CardTitle>
              Delete Confirmation
            </CardTitle>

            <CardDescription>
              Test deleting sample projects.
            </CardDescription>

          </CardHeader>

          <CardContent className="space-y-4">

            {projects.length === 0 ? (
              <p className="text-sm text-muted">
                No projects available.
              </p>
            ) : (
              projects.map((project) => (
                <div
                  key={project.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4"
                >
                  <p className="font-medium">
                    {project.name}
                  </p>

                  <Button
                    variant="danger"
                    size="sm"
                    icon={Trash2}
                    onClick={() =>
                      openDeleteDialog(project)
                    }
                  >
                    Delete
                  </Button>

                </div>
              ))
            )}

            <label className="flex items-center gap-2 text-sm">

              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(event) =>
                  setSimulateFailure(
                    event.target.checked
                  )
                }
                className="accent-primary"
              />

              Simulate API failure

            </label>

            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={resetDemo}
            >
              Reset Demo
            </Button>

          </CardContent>

        </Card>

        {/* Other Variants */}

        <Card>

          <CardHeader>

            <CardTitle>
              Other Confirmation Variants
            </CardTitle>

          </CardHeader>

          <CardContent className="flex flex-wrap gap-3">

            <Button
              icon={Send}
              onClick={() =>
                setDialogType("submit")
              }
            >
              Submit Project
            </Button>

            <Button
              variant="outline"
              icon={LogOut}
              onClick={() =>
                setDialogType("leave")
              }
            >
              Leave Workspace
            </Button>

          </CardContent>

        </Card>

        {/* Action Result */}

        {message && (
          <div
            role="status"
            className="rounded-lg bg-success-soft p-4 text-sm text-success"
          >
            {message}
          </div>
        )}

      </div>

      {/* Delete Dialog */}

      <ConfirmDialog
        open={dialogType === "delete"}
        onClose={closeDialog}
        onConfirm={handleDelete}
        title="Delete Project?"
        description={`Are you sure you want to delete ${selectedProject?.name ?? "this project"}?`}
        confirmText="Delete Project"
        variant="danger"
      />

      {/* Submit Dialog */}

      <ConfirmDialog
        open={dialogType === "submit"}
        onClose={closeDialog}
        onConfirm={handleSubmit}
        title="Submit Project?"
        description="Your project will be submitted for review."
        confirmText="Submit Project"
        variant="default"
      />

      {/* Leave Dialog */}

      <ConfirmDialog
        open={dialogType === "leave"}
        onClose={closeDialog}
        onConfirm={handleLeave}
        title="Leave Workspace?"
        description="You may lose access to this workspace."
        confirmText="Leave Workspace"
        variant="warning"
      />

    </main>
  );
}