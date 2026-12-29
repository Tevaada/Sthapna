"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/feedback/ToastProvider";
import { useAuth } from "../context/AuthProvider";

export function useSignOut() {
  const { logout } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const pending = useRef(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function signOut() {
    if (pending.current) return;
    pending.current = true;
    setIsLoggingOut(true);
    try {
      await logout();
      showToast({ type: "success", title: "Signed out successfully" });
      router.replace("/login");
    } catch {
      showToast({ type: "error", title: "Unable to sign out", description: "Please try again." });
    } finally {
      pending.current = false;
      setIsLoggingOut(false);
    }
  }

  return { signOut, isLoggingOut };
}
