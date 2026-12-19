import DashboardOverview from "@/features/dashboard/components/DashboardOverview";

export default async function DashboardPage({
  params,
}) {
  const { workspaceId } = await params;

  return (
    <DashboardOverview
      workspaceId={workspaceId}
    />
  );
}