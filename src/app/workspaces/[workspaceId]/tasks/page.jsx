
import PageContainer from "@/components/layout/PageContainer";

import PageHeader from "@/components/ui/PageHeader";

import TaskManager from "@/features/tasks/components/TaskManager";

import StatusProbe from "@/features/tasks/components/StatusProbe";
export default function TasksPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Tasks"
        description="Manage and track your project tasks."
      />

      <TaskManager />
      <StatusProbe />
    </PageContainer>
  );
}

