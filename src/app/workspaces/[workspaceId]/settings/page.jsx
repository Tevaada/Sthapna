"use client";

import { useState } from "react";
import { useParams } from "next/navigation";

import { Settings, Users } from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";

import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";

import WorkspaceGeneralSettings from "@/features/workspaces/components/WorkspaceGeneralSettings";

import WorkspaceMembersManager from "@/features/workspaces/components/WorkspaceMembersManager";

import { cn } from "@/lib/utils";

const tabs = [
  {
    id: "general",
    label: "General",
    icon: Settings,
  },
  {
    id: "members",
    label: "Members",
    icon: Users,
  },
];

export default function SettingsPage() {
  const { workspaceId } = useParams();

  const { getWorkspaceById } = useWorkspaces();

  const [activeTab, setActiveTab] =
    useState("general");

  const result = getWorkspaceById(workspaceId);

  if (!result) return null;

  return (
    <PageContainer>

      <PageHeader
        title="Settings"
        description="Manage your workspace preferences and team members."
      />

      {/* Settings Navigation */}

      <nav
        aria-label="Workspace settings"
        className="mb-6 flex gap-6 border-b border-border"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={activeTab === tab.id}
              className={cn(
                "flex items-center gap-2 border-b-2 px-2 py-3",
                "text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-foreground"
              )}
            >
              <Icon size={18} aria-hidden="true" />

              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* General Settings */}

      {activeTab === "general" && (
        <WorkspaceGeneralSettings
          key={workspaceId}
          workspaceId={workspaceId}
        />
      )}

      {/* Membership Management */}

      {activeTab === "members" && (
        <WorkspaceMembersManager
          key={workspaceId}
          workspaceId={workspaceId}
        />
      )}

    </PageContainer>
  );
}