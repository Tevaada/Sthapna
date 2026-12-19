
import Link from "next/link";

import {
  Layers,
  FolderKanban,
  Users,
  ChartNoAxesCombined,
} from "lucide-react";

const features = [
  {
    icon: FolderKanban,
    title: "Organize your projects",
    description: "Manage projects, milestones and tasks.",
  },
  {
    icon: Users,
    title: "Collaborate with your team",
    description: "Connect students and teachers in one workspace.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Track your progress",
    description: "Stay informed and achieve your project goals.",
  },
];

export default function AuthLayout({
  title,
  description,
  children,
}) {
  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-2">

      {/* Branding panel */}

      <aside
        className="
          hidden flex-col justify-between
          bg-sidebar p-10 text-white
          lg:flex xl:p-16
        "
      >
        <Link
          href="/"
          className="flex w-fit items-center gap-3"
        >
          <div className="rounded-lg bg-primary p-2.5">
            <Layers size={26} aria-hidden="true" />
          </div>

          <span className="text-2xl font-bold">
            Sthapna
          </span>
        </Link>

        <div className="max-w-lg">
          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
            Build Ideas Into Reality.
          </h1>

          <p className="mt-5 leading-relaxed text-slate-300">
            A collaborative workspace for students and
            teachers to manage projects, track progress
            and achieve more together.
          </p>

          <div className="mt-10 space-y-6">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex items-start gap-4"
                >
                  <div className="rounded-lg bg-white/10 p-3">
                    <Icon
                      size={22}
                      className="text-blue-300"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <h2 className="font-semibold">
                      {feature.title}
                    </h2>

                    <p className="mt-1 text-sm text-slate-300">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-sm text-slate-400">
          © Sthapna. All rights reserved.
        </p>
      </aside>

      {/* Authentication panel */}

      <section
        className="
          flex min-w-0 items-center justify-center
          px-5 py-10 sm:px-10 lg:px-12
        "
      >
        <div className="w-full max-w-md">

          {/* Mobile branding */}

          <Link
            href="/"
            className="mb-10 flex w-fit items-center gap-3 lg:hidden"
          >
            <div className="rounded-lg bg-primary p-2.5 text-white">
              <Layers size={24} aria-hidden="true" />
            </div>

            <span className="text-xl font-bold text-foreground">
              Sthapna
            </span>
          </Link>

          <div className="mb-10">
            <h2 className="text-3xl font-bold text-foreground">
              {title}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-muted">
              {description}
            </p>
          </div>

          {children}
        </div>
      </section>
    </main>
  );
}
