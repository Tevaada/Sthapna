"use client";

import { useState } from "react";

import {
  Plus,
  Trash2,
  Save,
  ArrowRight,
  Check,
} from "lucide-react";

import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";

export default function ButtonShowcasePage() {
  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState("");

  async function handleSave() {
    setLoading(true);
    setMessage("");

    try {
      // Simulate an API request
      await new Promise((resolve) => {
        setTimeout(resolve, 2000);
      });

      setMessage("Project saved successfully!");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-page">

      <PageHeader
        title="Button Component"
        description="Sthapna reusable button system."
      />

      <div className="space-y-6">

        {/* 1. Variants */}

        <section className="rounded-lg border border-border bg-surface p-card">

          <h2 className="mb-4 text-xl font-semibold">
            Button Variants
          </h2>

          <div className="flex flex-wrap gap-3">

            <Button variant="primary">
              Primary
            </Button>

            <Button variant="secondary">
              Secondary
            </Button>

            <Button variant="outline">
              Outline
            </Button>

            <Button variant="danger">
              Danger
            </Button>

            <Button variant="ghost">
              Ghost
            </Button>

          </div>

        </section>

        {/* 2. Sizes */}

        <section className="rounded-lg border border-border bg-surface p-card">

          <h2 className="mb-4 text-xl font-semibold">
            Button Sizes
          </h2>

          <div className="flex flex-wrap items-center gap-3">

            <Button size="sm">
              Small
            </Button>

            <Button size="md">
              Medium
            </Button>

            <Button size="lg">
              Large
            </Button>

          </div>

        </section>

        {/* 3. Icons */}

        <section className="rounded-lg border border-border bg-surface p-card">

          <h2 className="mb-4 text-xl font-semibold">
            Buttons with Icons
          </h2>

          <div className="flex flex-wrap gap-3">

            <Button icon={Plus}>
              Create Project
            </Button>

            <Button
              variant="danger"
              icon={Trash2}
            >
              Delete Project
            </Button>

            <Button
              variant="outline"
              icon={ArrowRight}
              iconPosition="right"
            >
              Continue
            </Button>

            <Button
              variant="secondary"
              icon={Check}
            >
              Complete
            </Button>

          </div>

        </section>

        {/* 4. States */}

        <section className="rounded-lg border border-border bg-surface p-card">

          <h2 className="mb-4 text-xl font-semibold">
            Button States
          </h2>

          <div className="flex flex-wrap gap-3">

            <Button>
              Default
            </Button>

            <Button disabled>
              Disabled
            </Button>

            <Button
              loading
              loadingText="Processing..."
            >
              Submit
            </Button>

          </div>

        </section>

        {/* 5. Full Width */}

        <section className="rounded-lg border border-border bg-surface p-card">

          <h2 className="mb-4 text-xl font-semibold">
            Full Width Button
          </h2>

          <Button fullWidth>
            Sign In
          </Button>

        </section>

        {/* 6. Interactive Example */}

        <section className="rounded-lg border border-border bg-surface p-card">

          <h2 className="mb-2 text-xl font-semibold">
            Interactive Loading Example
          </h2>

          <p className="mb-4 text-sm text-muted">
            Click the button to simulate saving
            a project.
          </p>

          <Button
            icon={Save}
            loading={loading}
            loadingText="Saving Project..."
            onClick={handleSave}
          >
            Save Project
          </Button>

          <p
            role="status"
            className="mt-4 text-sm font-medium text-success"
          >
            {message}
          </p>

        </section>

      </div>

    </main>
  );
}