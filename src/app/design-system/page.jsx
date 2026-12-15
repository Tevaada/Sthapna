import Link from "next/link";

export default function DesignSystemPage() {
  const colors = [
    {
      name: "Primary",
      className: "bg-primary",
      token: "--sth-primary",
    },
    {
      name: "Background",
      className: "bg-background",
      token: "--sth-background",
    },
    {
      name: "Surface",
      className: "bg-surface",
      token: "--sth-surface",
    },
    {
      name: "Sidebar",
      className: "bg-sidebar",
      token: "--sth-sidebar",
    },
    {
      name: "Success",
      className: "bg-success",
      token: "--sth-success",
    },
    {
      name: "Warning",
      className: "bg-warning",
      token: "--sth-warning",
    },
    {
      name: "Danger",
      className: "bg-danger",
      token: "--sth-danger",
    },
    {
      name: "Information",
      className: "bg-info",
      token: "--sth-info",
    },
  ];

  return (
    <main className="min-h-screen bg-background p-8 text-foreground">
      
      <Link
        href="/design-system/buttons"
        className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
      >
        View Button Component
      </Link>

      <Link
        href="/design-system/forms"
        className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
      >
        View Form Components
      </Link>

      <Link
        href="/design-system/display"
        className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
      >
        View Display Components
      </Link>

      <h1 className="text-3xl font-bold">
        Sthapna Design System
      </h1>

      <p className="mt-2 text-muted">
        Version 1.0 — Tailwind Theme
      </p>

      {/* Color System */}

      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-semibold">
          Color System
        </h2>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {colors.map((color) => (
            <div
              key={color.token}
              className="overflow-hidden rounded-lg border border-border bg-surface"
            >
              <div className={`h-24 ${color.className}`} />

              <div className="p-4">
                <h3 className="font-semibold">
                  {color.name}
                </h3>

                <p className="mt-1 break-all text-xs text-muted">
                  {color.token}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Typography */}

      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-semibold">
          Typography
        </h2>

        <div className="space-y-4 rounded-lg border border-border bg-surface p-6">

          <p className="text-4xl font-bold">
            Build Ideas Into Reality.
          </p>

          <p className="text-2xl font-semibold">
            Project Dashboard
          </p>

          <p className="text-base">
            Collaborate with your team and manage your projects.
          </p>

          <p className="text-sm text-muted">
            Supporting text and metadata.
          </p>

        </div>
      </section>

      {/* Buttons */}

      <section className="mt-10">
        <h2 className="mb-4 text-2xl font-semibold">
          Button Preview
        </h2>

        <div className="flex flex-wrap gap-4">

          <button
            type="button"
            className="rounded-md bg-primary px-6 py-3 text-white transition-colors hover:bg-primary-hover"
          >
            Primary Button
          </button>

          <button
            type="button"
            className="rounded-md bg-success px-6 py-3 text-white transition-opacity hover:opacity-90"
          >
            Approve
          </button>

          <button
            type="button"
            className="rounded-md bg-danger px-6 py-3 text-white transition-opacity hover:opacity-90"
          >
            Delete
          </button>

          <button
            type="button"
            disabled
            className="rounded-md bg-primary px-6 py-3 text-white disabled:opacity-50"
          >
            Disabled
          </button>

        </div>
      </section>
      
      {/* English and Khmer Typography */}

      <section className="mt-section">

        <h2 className="mb-4 text-2xl font-semibold">
          Multilingual Typography
        </h2>

        <div className="space-y-6 rounded-lg border border-border bg-surface p-card">

          {/* English */}

          <div lang="en">
            <h3 className="text-xl font-semibold">
              Build Ideas Into Reality.
            </h3>

            <p className="mt-2 text-base leading-relaxed text-muted">
              Collaborate with your team and manage
              your projects in one workspace.
            </p>
          </div>

          {/* Khmer */}

          <div lang="km" className="font-khmer">

            <h3 className="text-xl font-semibold leading-khmer">
              ស្ថាបនា — បង្កើតគំនិតឱ្យក្លាយជាការពិត
            </h3>

            <p className="mt-2 text-base leading-khmer text-muted">
              សហការជាមួយក្រុមរបស់អ្នក និងគ្រប់គ្រង
              គម្រោងទាំងអស់នៅក្នុងកន្លែងតែមួយ។
            </p>

          </div>

          {/* Mixed Language */}

          <div>
            <h3 className="text-xl font-semibold">
              Sthapna — <span lang="km">ស្ថាបនា</span>
            </h3>

            <p className="mt-2 text-sm leading-khmer text-muted">
              Project Management —
              <span lang="km"> ការគ្រប់គ្រងគម្រោង</span>
            </p>
          </div>

        </div>

      </section>
      <section className="mt-section">

        <h2 className="mb-4 text-xl font-semibold">
          Component Library
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {[
            {
              title: "Buttons",
              description: "Variants, sizes and loading states.",
              href: "/design-system/buttons",
            },
            {
              title: "Form Components",
              description: "Inputs, validation and form controls.",
              href: "/design-system/forms",
            },
            {
              title: "Display Components",
              description: "Cards, badges, avatars and progress.",
              href: "/design-system/display",
            },
            {
              title: "Overlay Components",
              description: "Modals, dropdowns and confirmation dialogs.",
              href: "/design-system/overlays",
            },
            {
              title: "UI States",
              description: "Loading, empty, error and success states.",
              href: "/design-system/states",
            }
          ].map((component) => (

            <Link
              key={component.href}
              href={component.href}
              className="block rounded-lg border border-border bg-surface p-card transition-shadow hover:shadow-md"
            >

              <h3 className="font-semibold text-foreground">
                {component.title}
              </h3>

              <p className="mt-2 text-sm text-muted">
                {component.description}
              </p>

              <span className="mt-4 inline-block text-sm font-medium text-primary">
                View Components →
              </span>

            </Link>

          ))}

        </div>

      </section>

    </main>
  );
}