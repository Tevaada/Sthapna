import {
  Folder,
  ListTodo,
  Users,
  CircleCheck,
  Plus,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";

import Button from "@/components/ui/Button";

import Card from "@/components/ui/Card";

import StatCard from "@/components/ui/StatCard";

import ProjectCard from "@/features/projects/components/ProjectCard";

import { getProjectsByWorkspaceId } from "@/data/projects";

const statistics = [
  {
    title: "Total Projects",
    value: 3,
    icon: Folder,
  },
  {
    title: "Active Tasks",
    value: 12,
    icon: ListTodo,
  },
  {
    title: "Team Members",
    value: 6,
    icon: Users,
  },
  {
    title: "Completed Projects",
    value: 1,
    icon: CircleCheck,
  },
];

export default function ResponsiveShowcasePage() {
  const projects = getProjectsByWorkspaceId("1");

  return (
    <main className="min-h-screen bg-background p-4 md:p-6 lg:p-page">

      <PageHeader
        title="Responsive Design"
        description="Learn how Sthapna adapts to different screen sizes."
      />

      {/* Section 1: Breakpoint Indicator */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          1. Current Breakpoint
        </h2>

        <Card className="p-card">

          <div className="rounded-lg bg-primary-soft p-4 font-medium text-primary">

            <span className="block sm:hidden">
              Default: Below 640px
            </span>

            <span className="hidden sm:block md:hidden">
              SM: 640px - 767px
            </span>

            <span className="hidden md:block lg:hidden">
              MD: 768px - 1023px
            </span>

            <span className="hidden lg:block xl:hidden">
              LG: 1024px - 1279px
            </span>

            <span className="hidden xl:block 2xl:hidden">
              XL: 1280px - 1535px
            </span>

            <span className="hidden 2xl:block">
              2XL: 1536px and above
            </span>

          </div>

        </Card>

      </section>

      {/* Section 2: Responsive Statistics */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          2. Responsive Statistics
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {statistics.map((stat) => (
            <StatCard
              key={stat.title}
              title={stat.title}
              value={stat.value}
              icon={stat.icon}
            />
          ))}

        </div>

      </section>

      {/* Section 3: Responsive Toolbar */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          3. Responsive Toolbar
        </h2>

        <Card className="p-card">

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

            <div className="min-w-0">

              <h3 className="text-lg font-semibold">
                Workspace Projects
              </h3>

              <p className="mt-1 text-sm text-muted">
                Organize and manage your projects.
              </p>

            </div>

            <Button
              icon={Plus}
              className="w-full shrink-0 md:w-auto"
            >
              New Project
            </Button>

          </div>

        </Card>

      </section>

      {/* Section 4: Responsive Project Cards */}

      <section className="mb-section">

        <h2 className="mb-4 text-xl font-semibold">
          4. Responsive Project Cards
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
            />
          ))}

        </div>

      </section>

      {/* Section 5: Responsive Typography */}

      <section>

        <h2 className="mb-4 text-xl font-semibold">
          5. Responsive Typography
        </h2>

        <Card className="p-card">

          <h3 className="text-2xl font-bold md:text-3xl lg:text-4xl">
            Build Ideas Into Reality
          </h3>

          <p className="mt-4 text-sm leading-relaxed text-muted md:text-base">
            Sthapna helps students and teachers
            collaborate, manage projects and
            track their progress in one workspace.
          </p>

        </Card>

      </section>

    </main>
  );
}