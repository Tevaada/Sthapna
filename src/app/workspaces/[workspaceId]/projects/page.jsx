import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";
import ProjectManager from "@/features/projects/components/ProjectManager";

export default function ProjectsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Projects"
        description="Organize and track projects in your workspace."
      />

      <ProjectManager />
    </PageContainer>
  );
}