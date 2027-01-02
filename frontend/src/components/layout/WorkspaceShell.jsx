"use client";

import {
  useState,
  useCallback,
} from "react";

import Sidebar from "./Sidebar";
import WorkspaceContextPanel from "./WorkspaceContextPanel";

import Header from "./Header";

import MobileDrawer from "./MobileDrawer";

export default function WorkspaceShell({
  workspace,
  contextPanel,
  children,
}) {
  const [
    isMobileMenuOpen,
    setIsMobileMenuOpen,
  ] = useState(false);

  const openMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(true);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <a
        href="#workspace-content"
        className="sr-only z-50 rounded-md bg-surface px-4 py-2 text-primary focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {/* Desktop and Tablet Sidebar */}

      <aside className="hidden shrink-0 md:flex">

        <Sidebar
          workspaceId={workspace?.id}
        />

      </aside>

      {(contextPanel || workspace) && (
        <div className="hidden w-sidebar shrink-0 lg:flex">
          {contextPanel ?? <WorkspaceContextPanel workspace={workspace} />}
        </div>
      )}

      {/* Mobile Navigation Drawer */}

      <MobileDrawer
        workspace={workspace}
        open={isMobileMenuOpen}
        onClose={closeMobileMenu}
      />

      {/* Main Application Area */}

      <div className="flex min-w-0 flex-1 flex-col">

        <Header
          workspace={workspace}
          onOpenMenu={openMobileMenu}
          isMobileMenuOpen={isMobileMenuOpen}
        />

        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto"
        >
          {children}
        </main>

      </div>

    </div>
  );
}
