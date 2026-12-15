"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  RotateCcw,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";

import { ErrorState } from "@/components/ui/feedback";

import { getErrorState } from "@/constants/errorStates";

export default function ErrorStatePage() {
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
        title="Error State Components"
        description="Reusable components for handling application failures."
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

      {/* Error Examples */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          Application Errors
        </h2>

        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">

          {/* Network Error */}

          <ErrorState
            {...getErrorState("network")}
            action={
              <Button
                icon={RotateCcw}
                onClick={() => handleAction("Network retry")}
              >
                Try Again
              </Button>
            }
          />

          {/* Server Error */}

          <ErrorState
            {...getErrorState("server")}
            action={
              <Button
                onClick={() => handleAction("Server retry")}
              >
                Retry
              </Button>
            }
          />

          {/* Unauthorized */}

          <ErrorState
            {...getErrorState("unauthorized")}
            action={
              <Button
                onClick={() => handleAction("Login")}
              >
                Log In
              </Button>
            }
          />

          {/* Forbidden */}

          <ErrorState
            {...getErrorState("forbidden")}
            action={
              <Button
                variant="outline"
                onClick={() => handleAction("Go back")}
              >
                Go Back
              </Button>
            }
          />

          {/* Not Found */}

          <ErrorState
            {...getErrorState("notFound")}
            action={
              <Button
                onClick={() => handleAction("View projects")}
              >
                View Projects
              </Button>
            }
          />

          {/* Timeout */}

          <ErrorState
            {...getErrorState("timeout")}
            action={
              <Button
                icon={RotateCcw}
                onClick={() => handleAction("Timeout retry")}
              >
                Try Again
              </Button>
            }
          />

        </div>

      </section>

      {/* Multiple Actions */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          Multiple Recovery Actions
        </h2>

        <ErrorState
          {...getErrorState("unexpected")}
          action={
            <Button
              icon={RotateCcw}
              onClick={() => handleAction("Retry")}
            >
              Try Again
            </Button>
          }
          secondaryAction={
            <Button
              variant="outline"
              onClick={() => handleAction("Go home")}
            >
              Go Home
            </Button>
          }
        />

      </section>

      {/* Size Variants */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          Size Variants
        </h2>

        <div className="space-y-4">

          <ErrorState
            size="sm"
            title="Small Error State"
            description="Suitable for small panels and widgets."
          />

          <ErrorState
            size="md"
            title="Medium Error State"
            description="Suitable for standard content sections."
          />

          <ErrorState
            size="lg"
            title="Large Error State"
            description="Suitable for large pages and content areas."
          />

        </div>

      </section>

      {/* Borderless Variant */}

      <section>

        <h2 className="mb-4 text-xl font-semibold">
          Borderless Variant
        </h2>

        <ErrorState
          bordered={false}
          title="Unable to load content"
          description="An error state without a surrounding border."
        />

      </section>

    </PageContainer>
  );
}