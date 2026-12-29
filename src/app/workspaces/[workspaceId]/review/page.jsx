import AcademicWorkList from "@/features/tasks/components/AcademicWorkList";

export default async function ReviewPage({ params }) {
  const { workspaceId } = await params;
  return <AcademicWorkList workspaceId={workspaceId} review />;
}
