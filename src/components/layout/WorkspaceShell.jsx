"use client";

import {
  useState,
  useCallback,
} from "react";

import Sidebar from "./Sidebar";

import Header from "./Header";

import MobileDrawer from "./MobileDrawer";

export default function WorkspaceShell({
  workspace,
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

      {/* Desktop and Tablet Sidebar */}

      <aside className="hidden shrink-0 md:flex">

        <Sidebar
          workspaceId={workspace.id}
        />

      </aside>

      {/* Mobile Navigation Drawer */}

      <MobileDrawer
        workspaceId={workspace.id}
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
          className="min-h-0 min-w-0 flex-1 overflow-y-auto"
        >
          {children}
        </main>

      </div>

    </div>
  );
}