import Link from "next/link";
import { Bell, CircleUserRound } from "lucide-react";

export default function Header({ workspace }) {

  return (
    <header className="flex h-header shrink-0 items-center justify-between border-b border-border bg-surface px-6">

      <div>
        <h2 className="font-semibold text-foreground">
          {workspace.name}
        </h2>

        <p className="text-xs text-muted">
          {workspace.members} Members
        </p>
      </div>

      <div className="flex items-center gap-5">

        <Link
          href={`/workspaces/${workspace.id}/notifications`}
          aria-label="Notifications"
          className="text-muted hover:text-primary"
        >
          <Bell size={22} />
        </Link>

        <Link
          href={`/workspaces/${workspace.id}/settings`}
          aria-label="Profile settings"
          className="text-muted hover:text-primary"
        >
          <CircleUserRound size={28} />
        </Link>

      </div>

    </header>
  );
}