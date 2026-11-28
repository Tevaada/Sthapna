import Link from "next/link";
import { workspaces } from "@/data/workspaces";

export default function WorkspacesPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-8">

      <div className="flex items-center justify-between">

        <h1 className="text-3xl font-bold text-slate-800">
          My Workspaces
        </h1>

        <Link
          href="/"
          className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700"
        >
          Back to Home
        </Link>

      </div>

      <p className="mt-2 text-slate-500">
        Manage your teams and collaborate on projects.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">

        {workspaces.map(workspace => (
          <Link
            key={workspace.id}
            href={`/workspaces/${workspace.id}/dashboard`}
            className="rounded-xl border border-slate-200 bg-white p-6 transition hover:shadow-lg"
          >

            <h2 className="text-xl font-bold text-slate-800">
              {workspace.name}
            </h2>

            <p className="mt-2 text-slate-500">
              {workspace.description}
            </p>

            <p className="mt-4 text-sm text-blue-600">
              {workspace.members} Members
            </p>

          </Link>
        ))}

      </div>

    </main>
  );
}