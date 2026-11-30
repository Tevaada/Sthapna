"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import {
  workspaceNavigation
} from "@/constants/workspaceNavigation";

export default function Sidebar({ workspaceId }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-sidebar shrink-0 flex-col bg-sidebar p-4 text-white">

      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary font-bold">
          S
        </div>

        <h1 className="text-xl font-bold">
          Sthapna
        </h1>
      </div>

      <p className="mb-3 px-3 text-xs font-semibold text-slate-400">
        WORKSPACE
      </p>

      <nav className="flex flex-1 flex-col gap-2 overflow-y-auto">

        {workspaceNavigation.map(item => {
          const Icon = item.icon;

          const href =
            `/workspaces/${workspaceId}/${item.path}`;

          const isActive =
            pathname === href ||
            pathname.startsWith(`${href}/`);

          return (
            <Link
              key={item.path}
              href={href}
              aria-current={
                pathname === href ? "page" : undefined
              }
              className={`flex items-center gap-3 rounded-md px-3 py-3 transition-colors ${
                isActive
                  ? "bg-primary text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}

      </nav>

      <Link
        href="/workspaces"
        className="mt-4 flex items-center gap-3 rounded-md px-3 py-3 text-slate-400 hover:bg-slate-800 hover:text-white"
      >
        <ArrowLeft size={20} />
        All Workspaces
      </Link>

    </aside>
  );
}