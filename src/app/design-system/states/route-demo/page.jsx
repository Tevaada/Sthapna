import Link from "next/link";

import {
  ArrowLeft,
  LoaderCircle,
  CircleAlert,
  FileQuestion,
  CircleCheck,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";

const scenarios = [
  {
    id: "success",
    title: "Successful Route",
    description: "Render a normal page.",
    icon: CircleCheck,
  },
  {
    id: "loading",
    title: "Loading Route",
    description: "Wait three seconds before displaying content.",
    icon: LoaderCircle,
  },
  {
    id: "error",
    title: "Error Route",
    description: "Trigger a controlled rendering error.",
    icon: CircleAlert,
  },
  {
    id: "missing",
    title: "Not Found Route",
    description: "Trigger the Next.js notFound function.",
    icon: FileQuestion,
  },
];

export default function RouteDemoPage() {
  return (
    <PageContainer>

      <Link
        href="/design-system/states"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-primary"
      >
        <ArrowLeft size={16} />
        Back to UI States
      </Link>

      <PageHeader
        title="Next.js Route States"
        description="Test automatic loading, error boundaries and Not Found pages."
      />

      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">

        {scenarios.map((scenario) => {
          const Icon = scenario.icon;

          return (
            <Card
              key={scenario.id}
              className="p-card"
            >
              <Icon
                size={30}
                className="mb-4 text-primary"
                aria-hidden="true"
              />

              <h2 className="text-lg font-semibold">
                {scenario.title}
              </h2>

              <p className="mt-2 text-sm text-muted">
                {scenario.description}
              </p>

              <Link
                href={`/design-system/states/route-demo/${scenario.id}`}
                prefetch={false}
                className="mt-5 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
              >
                Run Test
              </Link>

            </Card>
          );
        })}

      </div>

    </PageContainer>
  );
}