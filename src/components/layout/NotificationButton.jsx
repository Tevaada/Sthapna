import Link from "next/link";
import { Bell } from "lucide-react";

export default function NotificationButton({
  workspaceId,
  unreadCount = 0,
}) {
  const count = Math.max(0, unreadCount);

  return (
    <Link
      href={`/workspaces/${workspaceId}/notifications`}
      aria-label={`Notifications, ${count} unread`}
      title="Notifications"
      className="
        relative inline-flex h-11 w-11 shrink-0
        items-center justify-center
        rounded-md text-muted
        transition-colors
        hover:bg-neutral-soft
        hover:text-primary
      "
    >
      <Bell size={22} aria-hidden="true" />

      {count > 0 && (
        <span
          aria-hidden="true"
          className="
            absolute right-0.5 top-0.5
            flex h-4 min-w-4
            items-center justify-center
            rounded-full bg-danger
            px-1 text-[10px]
            font-semibold text-white
            ring-2 ring-surface
          "
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}