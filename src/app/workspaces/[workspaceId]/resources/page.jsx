import ResourceLibrary from "@/features/resources/ResourceLibrary";
import { isResourceCategory } from "@/features/resources/resourceModel";

export default async function ResourcesPage({ params, searchParams }) {
  const { workspaceId } = await params;
  const { category, resource } = await searchParams;
  return (
    <ResourceLibrary workspaceId={workspaceId} category={isResourceCategory(category) ? category : "all"}
      initialResourceId={typeof resource === "string" && /^[a-z0-9_-]{1,128}$/i.test(resource) ? resource : null} />
  );
}
