"use client";

import { useState } from "react";

import {
  Plus,
  Eye,
  Pencil,
  Users,
  Trash2,
  ChevronDown,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";

import Button from "@/components/ui/Button";

import Card, {
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/Card";

import Modal from "@/components/ui/overlay/Modal";

import Dropdown, {
  DropdownItem,
  DropdownSeparator,
} from "@/components/ui/overlay/Dropdown";

export default function OverlayShowcasePage() {
  const [isOpen, setIsOpen] = useState(false);

  const [selectedAction, setSelectedAction] =
    useState("No action selected");

  function handleAction(action) {
    setSelectedAction(action);
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-page">

      <PageHeader
        title="Overlay Components"
        description="Test modal dialogs and dropdown menus."
      />

      <div className="space-y-6">

        {/* Modal Showcase */}

        <Card>

          <CardHeader>

            <CardTitle>
              Modal Component
            </CardTitle>

            <CardDescription>
              Test the reusable dialog component.
            </CardDescription>

          </CardHeader>

          <CardContent>

            <Button
              icon={Plus}
              onClick={() => setIsOpen(true)}
            >
              Open Modal
            </Button>

          </CardContent>

        </Card>

        {/* Dropdown Showcase */}

        <Card>

          <CardHeader>

            <CardTitle>
              Dropdown Component
            </CardTitle>

            <CardDescription>
              Test contextual actions and
              keyboard navigation.
            </CardDescription>

          </CardHeader>

          <CardContent className="space-y-6">

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4">

              <div>

                <h3 className="font-semibold">
                  Default Dropdown
                </h3>

                <p className="mt-1 text-sm text-muted">
                  Click the three-dot button.
                </p>

              </div>

              <Dropdown label="Project actions">

                <DropdownItem
                  icon={Eye}
                  onClick={() =>
                    handleAction("View Project")
                  }
                >
                  View Project
                </DropdownItem>

                <DropdownItem
                  icon={Pencil}
                  onClick={() =>
                    handleAction("Edit Project")
                  }
                >
                  Edit Project
                </DropdownItem>

                <DropdownItem
                  icon={Users}
                  disabled
                >
                  Manage Members
                </DropdownItem>

                <DropdownSeparator />

                <DropdownItem
                  icon={Trash2}
                  variant="danger"
                  onClick={() =>
                    handleAction("Delete Project")
                  }
                >
                  Delete Project
                </DropdownItem>

              </Dropdown>

            </div>

            {/* Custom Trigger */}

            <div className="rounded-lg border border-border p-4">

              <h3 className="mb-3 font-semibold">
                Custom Trigger
              </h3>

              <Dropdown
                label="More actions"
                align="left"
                trigger={
                  <span className="flex items-center gap-2 text-sm font-medium">
                    More Actions

                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                    />
                  </span>
                }
              >

                <DropdownItem
                  icon={Eye}
                  onClick={() =>
                    handleAction("View Details")
                  }
                >
                  View Details
                </DropdownItem>

                <DropdownItem
                  icon={Pencil}
                  onClick={() =>
                    handleAction("Edit Details")
                  }
                >
                  Edit Details
                </DropdownItem>

              </Dropdown>

            </div>

            {/* Action Result */}

            <div
              role="status"
              className="rounded-lg bg-primary-soft p-4"
            >

              <p className="text-sm font-medium text-primary">
                Selected Action
              </p>

              <p className="mt-2 text-sm text-foreground">
                {selectedAction}
              </p>

            </div>

          </CardContent>

        </Card>

      </div>

      {/* Existing Modal */}

      <Modal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title="Example Modal"
        description="This is our reusable modal component."
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>

            <Button
              onClick={() => setIsOpen(false)}
            >
              Confirm
            </Button>
          </>
        }
      >

        <div className="space-y-4">

          <p className="text-sm text-muted">
            Our Modal component supports custom
            content, keyboard interactions,
            multiple sizes and reusable actions.
          </p>

          <div className="rounded-lg border border-border bg-background p-4">

            <p className="font-medium">
              Current Modal State
            </p>

            <p className="mt-2 text-sm text-primary">
              isOpen = {String(isOpen)}
            </p>

          </div>

        </div>

      </Modal>

    </main>
  );
}