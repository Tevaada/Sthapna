import { notFound } from "next/navigation";
import { getWorkspaceById } from "@/data/workspaces";

export default async function DashboardPage({ params }) {

  const { workspaceId } = await params;

  const workspace = getWorkspaceById(workspaceId);

  if (!workspace) {
    notFound();
  }

  const statistics = [
    {
      id: 1,
      title: "Total Projects",
      value: workspace.totalProjects
    },
    {
      id: 2,
      title: "Active Tasks",
      value: workspace.activeTasks
    },
    {
      id: 3,
      title: "Team Members",
      value: workspace.members
    }
  ];

  return (
    <section className="p-8">

      <h1 className="text-3xl font-bold text-slate-800">
        Dashboard
      </h1>

      <p className="mt-2 text-slate-500">
        Welcome to {workspace.name}.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">

        {statistics.map(item => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 bg-white p-6"
          >

            <p className="text-slate-500">
              {item.title}
            </p>

            <h2 className="mt-2 text-3xl font-bold text-blue-600">
              {item.value}
            </h2>

          </div>
        ))}

      </div>

    </section>
  );
}