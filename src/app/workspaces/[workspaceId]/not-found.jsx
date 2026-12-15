import NotFoundState from "@/components/ui/feedback/NotFoundState";

export default function WorkspaceNotFound() {
  return (
    <NotFoundState
      title="Workspace not found"
      description="The requested workspace does not exist or is no longer available."
      backHref="/workspaces"
      backLabel="My Workspaces"
    />
  );
}