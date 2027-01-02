import AcademicWorkDetails from "@/features/tasks/components/AcademicWorkDetails";

export default async function ReviewDetailsPage({ params }) {
  const { workspaceId, taskId, submissionId } = await params;
  return <AcademicWorkDetails workspaceId={workspaceId} taskId={taskId} submissionId={submissionId} />;
}
