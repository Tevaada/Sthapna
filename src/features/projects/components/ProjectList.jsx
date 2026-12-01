import ProjectCard from "./ProjectCard";

export default function ProjectList({
  projects = [],
  onEdit,
  onDelete,
}) {
  return (
    <section className="mt-8">

      <div className="mb-4">

        <h2 className="text-xl font-semibold text-foreground">
          My Projects ({projects.length})
        </h2>

        <p className="mt-1 text-sm text-muted">
          View and manage your workspace projects.
        </p>

      </div>

      {projects.length === 0 ? (

        <div className="rounded-lg border border-dashed border-border bg-surface p-card text-center">

          <p className="text-sm text-muted">
            No projects available.
          </p>

        </div>

      ) : (

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}

        </div>

      )}

    </section>
  );
}