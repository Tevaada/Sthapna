"use client";

import { useEffect } from "react";
import Link from "next/link";

import {
  CircleAlert,
  RotateCcw,
  ArrowLeft,
} from "lucide-react";

import Button from "@/components/ui/Button";
import PageContainer from "@/components/layout/PageContainer";

import ErrorState from "./ErrorState";

export default function RouteError({
  error,
  reset,
  title = "Unable to load this page",
  description = "An unexpected error occurred. Please try again.",
  backHref = "/workspaces",
  backLabel = "My Workspaces",
}) {
  useEffect(() => {
    console.error("Route rendering error:", error);
  }, [error]);

  return (
    <PageContainer>

      <ErrorState
        icon={CircleAlert}
        title={title}
        description={description}
        size="lg"
        announce
        action={
          <Button
            icon={RotateCcw}
            onClick={() => reset()}
          >
            Try Again
          </Button>
        }
        secondaryAction={
          <Link
            href={backHref}
            className="
              inline-flex items-center justify-center
              gap-2 rounded-md border border-border
              bg-surface px-4 py-2
              text-sm font-medium text-foreground
              transition-colors hover:bg-neutral-soft
            "
          >
            <ArrowLeft size={16} />
            {backLabel}
          </Link>
        }
      />

    </PageContainer>
  );
}