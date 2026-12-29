
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { useAuth } from "../context/AuthProvider";

export default function GuestGuard({ children, destination = "/workspaces" }) {
  const router = useRouter();

  const {
    isAuthenticated,
    isInitializing,
  } = useAuth();

  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      router.replace(destination);
    }
  }, [
    isAuthenticated,
    isInitializing,
    destination,
    router,
  ]);

  if (isInitializing || isAuthenticated) {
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
