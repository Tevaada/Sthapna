import Link from "next/link";
import { Settings, Users } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import WorkspaceGeneralSettings from "@/features/workspaces/components/WorkspaceGeneralSettings";
import WorkspaceMembersManager from "@/features/workspaces/components/WorkspaceMembersManager";

export default async function SettingsPage({ params, searchParams }) {
  const { workspaceId } = await params;
  const { section } = await searchParams;
  const base = `/workspaces/${encodeURIComponent(workspaceId)}/settings`;
  const members = section === "members";

  return (
    <PageContainer>
      <div className="mx-auto max-w-4xl">
        <nav className="mb-5 flex flex-wrap gap-4 border-b border-border lg:hidden" aria-label="Workspace settings">
          {[[base, "General", Settings, !members], [`${base}?section=members`, "Members", Users, members]].map(([href, label, Icon, active]) => (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-2 border-b-2 px-2 text-sm font-medium ${active ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`}>
              <Icon size={16} aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
        {members ? <WorkspaceMembersManager workspaceId={workspaceId} /> :
          <WorkspaceGeneralSettings workspaceId={workspaceId} />}
      </div>
    </PageContainer>
  );
}
