import Link from "next/link";
import { Bell, CircleUserRound } from "lucide-react";

export default function Header({ workspace }) {

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">

      <div>
        <h2 className="font-semibold text-slate-800">
          {workspace.name}
        </h2>

        <p className="text-xs text-slate-500">
          {workspace.members} Members
        </p>
      </div>

      <div className="flex items-center gap-5">

        <Link
          href={`/workspaces/${workspace.id}/notifications`}
          aria-label="Notifications"
          className="text-slate-600 hover:text-blue-600"
        >
          <Bell size={22} />
        </Link>

        <Link
          href={`/workspaces/${workspace.id}/settings`}
          aria-label="Profile settings"
          className="text-slate-600 hover:text-blue-600"
        >
          <CircleUserRound size={28} />
        </Link>

      </div>

    </header>
  );
}