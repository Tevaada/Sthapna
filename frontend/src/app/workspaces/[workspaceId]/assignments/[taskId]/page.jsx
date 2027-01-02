import AcademicWorkDetails from "@/features/tasks/components/AcademicWorkDetails";

export default async function AssignmentPage({ params }) {
  const { workspaceId, taskId } = await params;
  return <AcademicWorkDetails workspaceId={workspaceId} taskId={taskId} />;
}
