"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  FolderOpen,
  ListTodo,
  MessageSquare,
  Search,
  Bell,
  Files,
  Plus,
  RotateCcw,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";

import { EmptyState } from "@/components/ui/feedback";

export default function EmptyStatePage() {
  const [message, setMessage] = useState("");

  function handleAction(actionName) {
    setMessage(`${actionName} action triggered.`);
  }

  return (
    <PageContainer>

      <Link
        href="/design-system/states"
        className="
          mb-5 inline-flex items-center gap-2
          text-sm font-medium text-primary
          hover:text-primary-hover
        "
      >
        <ArrowLeft size={16} />
        Back to UI States
      </Link>

      <PageHeader
        title="Empty State Components"
        description="Reusable placeholders for situations where no content is available."
      />

      {/* Action Feedback */}

      {message && (
        <div
          role="status"
          className="mb-6 rounded-lg bg-success-soft p-4 text-sm text-success"
        >
          {message}
        </div>
      )}

      {/* Empty State Examples */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          Application Examples
        </h2>

        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">

          {/* Projects */}

          <EmptyState
            icon={FolderOpen}
            title="No projects yet"
            description="Create your first project to start collaborating with your team."
            action={
              <Button
                icon={Plus}
                onClick={() => handleAction("New Project")}
              >
                New Project
              </Button>
            }
          />

          {/* Tasks */}

          <EmptyState
            icon={ListTodo}
            title="No tasks yet"
            description="Create tasks to organize and track your project activities."
            action={
              <Button
                icon={Plus}
                onClick={() => handleAction("New Task")}
              >
                New Task
              </Button>
            }
          />

          {/* Channels */}

          <EmptyState
            icon={MessageSquare}
            title="No messages yet"
            description="Start a conversation with your workspace members."
            action={
              <Button
                onClick={() => handleAction("Send Message")}
              >
                Send Message
              </Button>
            }
          />

          {/* Search Results */}

          <EmptyState
            icon={Search}
            title="No results found"
            description="Try another keyword or clear your search filters."
            action={
              <Button
                variant="outline"
                icon={RotateCcw}
                onClick={() => handleAction("Clear Search")}
              >
                Clear Search
              </Button>
            }
          />

          {/* Resources */}

          <EmptyState
            icon={Files}
            title="No resources yet"
            description="Upload documents and learning materials for your team."
            action={
              <Button
                icon={Plus}
                onClick={() => handleAction("Upload Resource")}
              >
                Upload Resource
              </Button>
            }
          />

          {/* Notifications */}

          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="You have no new notifications."
          />

        </div>

      </section>

      {/* Size Variants */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          Size Variants
        </h2>

        <div className="space-y-4">

          <EmptyState
            size="sm"
            title="Small Empty State"
            description="Suitable for small panels and widgets."
          />

          <EmptyState
            size="md"
            title="Medium Empty State"
            description="Suitable for standard content sections."
          />

          <EmptyState
            size="lg"
            title="Large Empty State"
            description="Suitable for large pages and content areas."
          />

        </div>

      </section>

      {/* Borderless Variant */}

      <section>

        <h2 className="mb-4 text-xl font-semibold">
          Borderless Variant
        </h2>

        <EmptyState
          bordered={false}
          icon={FolderOpen}
          title="Nothing to display"
          description="An empty state without a surrounding border."
        />

      </section>

    </PageContainer>
  );
}