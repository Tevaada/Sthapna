"use client";

import Link from "next/link";

import { usePathname } from "next/navigation";

import { ArrowLeft } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  workspaceNavigation,
} from "@/constants/workspaceNavigation";

export default function Sidebar({
  workspaceId,
  variant = "responsive",
  onNavigate,
}) {
  const pathname = usePathname();

  const isResponsive =
    variant === "responsive";

  return (
    <div
      className={cn(
        "flex h-full shrink-0 flex-col",
        "bg-sidebar text-white",

        isResponsive
          ? "w-sidebar-compact lg:w-sidebar"
          : "w-sidebar"
      )}
    >

      {/* Brand Section */}

      <div
        className={cn(
          "flex h-header shrink-0 items-center",
          "gap-3 border-b border-white/10",

          isResponsive
            ? "justify-center lg:justify-start lg:px-5"
            : "px-5"
        )}
      >

        <div
          className="
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-lg bg-primary
            text-lg font-bold text-white
          "
          aria-hidden="true"
        >
          S
        </div>

        <div
          className={cn(
            "min-w-0",

            isResponsive
              ? "hidden lg:block"
              : "block"
          )}
        >

          <h2 className="text-lg font-bold">
            Sthapna
          </h2>

          <p className="text-xs text-slate-400">
            Project Workspace
          </p>

        </div>

      </div>

      {/* Main Navigation */}

      <nav
        aria-label="Workspace navigation"
        className="
          min-h-0 flex-1
          overflow-y-auto
          px-3 py-5
        "
      >

        <div className="space-y-1">

          {workspaceNavigation.map((item) => {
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
                onClick={() => onNavigate?.()}
                aria-label={item.label}
                aria-current={
                  isActive ? "page" : undefined
                }
                title={item.label}
                className={cn(
                  "flex min-h-11 items-center",
                  "gap-3 rounded-md",
                  "px-3 py-2.5",
                  "text-sm font-medium",
                  "transition-colors duration-200",

                  isResponsive
                    ? "justify-center lg:justify-start"
                    : "justify-start",

                  isActive
                    ? "bg-primary text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >

                <Icon
                  size={20}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <span
                  className={cn(
                    "min-w-0 truncate",

                    isResponsive
                      ? "hidden lg:block"
                      : "block"
                  )}
                >
                  {item.label}
                </span>

              </Link>
            );
          })}

        </div>

      </nav>

      {/* Back to Workspaces */}

      <div
        className="
          shrink-0 border-t
          border-white/10 p-3
        "
      >

        <Link
          href="/workspaces"
          onClick={() => onNavigate?.()}
          aria-label="Back to Workspaces"
          title="Back to Workspaces"
          className={cn(
            "flex min-h-11 items-center",
            "gap-3 rounded-md",
            "px-3 py-2.5",
            "text-sm font-medium text-slate-300",
            "transition-colors duration-200",
            "hover:bg-white/10 hover:text-white",

            isResponsive
              ? "justify-center lg:justify-start"
              : "justify-start"
          )}
        >

          <ArrowLeft
            size={20}
            className="shrink-0"
            aria-hidden="true"
          />

          <span
            className={cn(
              isResponsive
                ? "hidden lg:block"
                : "block"
            )}
          >
            Workspaces
          </span>

        </Link>

      </div>

    </div>
  );
}