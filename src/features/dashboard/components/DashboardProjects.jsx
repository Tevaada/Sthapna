import Link from "next/link";
import { ArrowUpRight, Folder } from "lucide-react";

import Card from "@/components/ui/Card";
import Progress from "@/components/ui/Progress";
import Badge from "@/components/ui/Badge";
import { projectStatusConfig } from "@/constants/projectStatus";

export default function DashboardProjects({ workspaceId, projects, summary, isManager }) {
  const href = `/workspaces/${workspaceId}`;
  return (
    <section aria-labelledby="project-overview-title" className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="project-overview-title" className="text-lg font-semibold">Project progress</h2>
        <Link href={`${href}/projects`} className="text-sm font-medium text-primary hover:underline">View projects</Link>
      </div>
      <Card className="divide-y divide-border overflow-hidden">
        {projects.length === 0 ? (
          <p className="p-4 text-sm text-muted">No projects to show.</p>
        ) : (
          <>
            <div className="px-4 py-3">
              <Progress value={summary.averageProgress} label={isManager ? "Overall project progress" : "My project progress"} />
            </div>
            {projects.slice(0, 4).map((project) => (
              <Link
                key={project.id}
                href={`${href}/tasks?project=${encodeURIComponent(project.id)}`}
                className="block min-w-0 space-y-3 p-4 hover:bg-primary-soft focus-visible:outline-offset-[-2px]"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Folder size={16} className="shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 wrap-break-word text-sm font-semibold">{project.name}</span>
                  <Badge variant={projectStatusConfig[project.status]?.variant}>{project.status}</Badge>
                  <ArrowUpRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
                </div>
                <Progress value={project.progress} label={`${project.name} progress`} />
              </Link>
            ))}
          </>
        )}
      </Card>
    </section>
  );
}
