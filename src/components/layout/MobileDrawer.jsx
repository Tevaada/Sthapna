"use client";

import { useEffect, useRef } from "react";

import { X } from "lucide-react";

import Sidebar from "./Sidebar";
import WorkspaceContextPanel from "./WorkspaceContextPanel";

export default function MobileDrawer({
  open = false,
  onClose,
  workspace,
}) {
  const dialogRef = useRef(null);

  // Synchronize React state with native dialog.

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  // Close when the corresponding desktop navigation becomes available.

  useEffect(() => {
    if (!open) return;

    const mediaQuery = window.matchMedia(
      workspace ? "(min-width: 64rem)" : "(min-width: 48rem)"
    );

    function handleResize(event) {
      if (event.matches) {
        onClose?.();
      }
    }

    if (mediaQuery.matches) {
      onClose?.();
    }

    mediaQuery.addEventListener(
      "change",
      handleResize
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleResize
      );
    };
  }, [open, onClose, workspace]);

  // Handle Escape key.

  function handleCancel(event) {
    event.preventDefault();

    onClose?.();
  }

  // Handle clicking outside the drawer.

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose?.();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      id="mobile-navigation-drawer"
      aria-label="Mobile navigation"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className="
        fixed inset-y-0 left-0 right-auto
        m-0
        h-dvh max-h-none
        w-[min(320px,100vw)] max-w-full
        overflow-hidden
        border-0
        bg-sidebar p-0 text-white
        shadow-xl
        backdrop:bg-black/50
      "
    >

      <div className="flex h-full flex-col">

        {/* Drawer Toolbar */}

        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-2">

          <span className="text-xs font-medium text-slate-300">
            Navigation
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="
              rounded-md p-2
              text-slate-300
              transition-colors
              hover:bg-white/10
              hover:text-white
            "
          >
            <X
              size={22}
              aria-hidden="true"
            />
          </button>

        </div>

        {/* Reuse Existing Sidebar */}

        <div className="flex min-h-0 flex-1">

          <Sidebar
            workspaceId={workspace?.id}
            onNavigate={onClose}
          />

          {workspace && <WorkspaceContextPanel workspace={workspace} onNavigate={onClose} />}
        </div>

      </div>

    </dialog>
  );
}
