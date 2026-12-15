import Link from "next/link";
import { notFound } from "next/navigation";

import {
  CircleCheck,
  ArrowLeft,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({
  params,
}) {
  const { scenario } = await params;

  // Loading Scenario

  if (scenario === "loading") {
    await new Promise((resolve) => {
      setTimeout(resolve, 3000);
    });
  }

  // Error Scenario

  if (scenario === "error") {
    throw new Error(
      "Intentional route demonstration error."
    );
  }

  // Not Found Scenario

  if (
    scenario !== "success" &&
    scenario !== "loading"
  ) {
    notFound();
  }

  // Successful Rendering

  return (
    <PageContainer>

      <Card className="p-card">

        <div className="flex flex-col items-center gap-4 py-12 text-center">

          <CircleCheck
            size={56}
            className="text-success"
            aria-hidden="true"
          />

          <h1 className="text-2xl font-bold">
            Route loaded successfully
          </h1>

          <p className="text-sm text-muted">
            Next.js successfully rendered the requested page.
          </p>

          <Link
            href="/design-system/states/route-demo"
            className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-primary"
          >
            <ArrowLeft size={16} />
            Back to Route Tests
          </Link>

        </div>

      </Card>

    </PageContainer>
  );
}