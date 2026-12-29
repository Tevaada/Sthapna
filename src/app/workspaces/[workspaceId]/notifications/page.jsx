import NotificationInbox from "@/features/schedule/NotificationInbox";

export default async function WorkspaceNotificationsPage({ params }) {
  const { workspaceId } = await params;
  return <NotificationInbox workspaceId={workspaceId} />;
}
