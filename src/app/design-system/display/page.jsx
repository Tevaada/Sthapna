import {
  Folder,
  Users,
  ListTodo,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";

import Card, {
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/Card";

import Button from "@/components/ui/Button";

import Badge from "@/components/ui/Badge";

import Avatar from "@/components/ui/Avatar";

import AvatarGroup from "@/components/ui/AvatarGroup";

import Progress from "@/components/ui/Progress";

import StatCard from "@/components/ui/StatCard";

import ProjectCard from "@/features/projects/components/ProjectCard";

import { projects } from "@/data/projects";

const members = [
  { id: 1, name: "John Doe" },
  { id: 2, name: "Sok Kim" },
  { id: 3, name: "Mia Lee" },
  { id: 4, name: "Sam Ray" },
  { id: 5, name: "Kim Tan" },
];

const variants = [
  "default",
  "primary",
  "success",
  "warning",
  "danger",
  "info",
  "outline",
];

export default function DisplayShowcasePage() {
  return (
    <main className="min-h-screen bg-background p-4 md:p-page">

      <PageHeader
        title="Display Components"
        description="Cards, badges, avatars and progress indicators."
      />

      <div className="space-y-6">

        {/* Card */}

        <Card>

          <CardHeader>

            <CardTitle>
              Card Component
            </CardTitle>

            <CardDescription>
              Reusable content container.
            </CardDescription>

          </CardHeader>

          <CardContent>
            <p className="text-sm text-muted">
              This is the main card content.
            </p>
          </CardContent>

          <CardFooter>
            <Button>Primary Action</Button>

            <Button variant="outline">
              Cancel
            </Button>
          </CardFooter>

        </Card>

        {/* Badges */}

        <Card>

          <CardHeader>
            <CardTitle>Badge Variants</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-wrap gap-3">

            {variants.map((variant) => (
              <Badge
                key={variant}
                variant={variant}
                dot
              >
                {variant}
              </Badge>
            ))}

          </CardContent>

        </Card>

        {/* Avatars */}

        <Card>

          <CardHeader>
            <CardTitle>Avatar Sizes</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-wrap items-center gap-4">

            {["xs", "sm", "md", "lg", "xl"].map(
              (size) => (
                <Avatar
                  key={size}
                  name="John Doe"
                  size={size}
                />
              )
            )}

            <Avatar size="lg" />

            <Avatar
              name="Image Fallback"
              src="/missing-avatar.png"
              size="lg"
            />

          </CardContent>

        </Card>

        {/* Avatar Group */}

        <Card>

          <CardHeader>
            <CardTitle>Avatar Group</CardTitle>
          </CardHeader>

          <CardContent>

            <AvatarGroup
              members={members}
              max={3}
              size="md"
            />

          </CardContent>

        </Card>

        {/* Progress */}

        <Card>

          <CardHeader>
            <CardTitle>Progress Indicators</CardTitle>
          </CardHeader>

          <CardContent className="space-y-5">

            <Progress
              value={0}
              label="Not Started"
            />

            <Progress
              value={25}
              label="Getting Started"
            />

            <Progress
              value={65}
              label="In Progress"
            />

            <Progress
              value={100}
              label="Completed"
              variant="success"
            />

          </CardContent>

        </Card>

        {/* Statistics */}

        <div className="grid gap-4 md:grid-cols-3">

          <StatCard
            title="Projects"
            value={12}
            icon={Folder}
          />

          <StatCard
            title="Tasks"
            value={24}
            icon={ListTodo}
          />

          <StatCard
            title="Members"
            value={6}
            icon={Users}
          />

        </div>

        {/* Project Cards */}

        <section>

          <h2 className="mb-4 text-xl font-semibold">
            Project Cards
          </h2>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
              />
            ))}

          </div>

        </section>

      </div>

    </main>
  );
}