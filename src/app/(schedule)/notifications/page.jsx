import NotificationInbox from "@/features/schedule/NotificationInbox";

export default async function NotificationsPage({ searchParams }) {
  const { workspace } = await searchParams;
  return <NotificationInbox initialWorkspace={typeof workspace === "string" ? workspace : "all"} />;
}
