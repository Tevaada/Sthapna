import AcademicWorkList from "@/features/tasks/components/AcademicWorkList";

export default async function AssignmentsPage({ params }) {
  const { workspaceId } = await params;
  return <AcademicWorkList workspaceId={workspaceId} />;
}
