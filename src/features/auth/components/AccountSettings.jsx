"use client";

import { LogOut } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageContainer from "@/components/layout/PageContainer";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import { useAuth } from "../context/AuthProvider";
import { useSignOut } from "../hooks/useSignOut";

export default function AccountSettings() {
  const { user } = useAuth();
  const { signOut, isLoggingOut } = useSignOut();
  if (!user) return null;
  const role = user.role === "teacher" ? "Teacher" : "Student";

  return (
    <WorkspaceShell>
      <PageContainer>
        <div className="mx-auto max-w-3xl space-y-4">
          <Card className="space-y-5 p-card">
            <h2 className="text-lg font-semibold">Profile</h2>
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={user.fullName} src={user.avatar} size="lg" />
              <div className="min-w-0">
                <p className="wrap-break-word font-semibold">{user.fullName}</p>
                <Badge variant="primary">{role}</Badge>
              </div>
            </div>
            <dl className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-sm text-muted">Email address</dt>
                <dd className="mt-1 wrap-break-word text-sm">{user.email}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Account type</dt>
                <dd className="mt-1 text-sm">{role}</dd>
              </div>
            </dl>
          </Card>
          <Card className="flex flex-wrap items-center justify-between gap-3 p-card">
            <h2 className="text-lg font-semibold">Session</h2>
            <Button type="button" variant="outline" icon={LogOut} onClick={signOut}
              loading={isLoggingOut} loadingText="Signing out…">Sign out</Button>
          </Card>
        </div>
      </PageContainer>
    </WorkspaceShell>
  );
}
