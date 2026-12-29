
"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { useAuth } from "../context/AuthProvider";
import { authPageHref } from "../utils/authDestination";

export default function AuthGuard({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const {
    isAuthenticated,
    isInitializing,
  } = useAuth();

  useEffect(() => {
    if (!isInitializing && !isAuthenticated) {
      router.replace(authPageHref("/login", pathname + window.location.search + window.location.hash));
    }
  }, [
    isAuthenticated,
    isInitializing,
    pathname,
    router,
  ]);

  if (isInitializing || !isAuthenticated) {
    return (
      <div
        role="status"
        className="
          flex min-h-dvh flex-col
          items-center justify-center
          gap-4 bg-background
        "
      >
        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
          aria-hidden="true"
        />

        <p className="text-sm text-muted">
          Checking your session...
        </p>
      </div>
    );
  }

  return children;
}
