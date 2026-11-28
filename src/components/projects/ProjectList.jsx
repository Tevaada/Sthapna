export default function ProjectList({ projects }) {

  return (
    <section className="mt-8 w-full max-w-3xl px-4">

      <h2 className="mb-4 text-2xl font-bold text-slate-800">
        My Projects ({projects.length})
      </h2>

      {projects.length === 0 ? (

        <p className="text-slate-500">
          No projects available.
        </p>

      ) : (

        <div className="grid gap-4 md:grid-cols-3">

          {projects.map(project => (
            <div
              key={project.id}
              className="rounded-xl bg-white p-5 shadow"
            >
              <h3 className="text-lg font-bold text-slate-800">
                {project.name}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {project.description}
              </p>

              <p className="mt-4 text-sm font-medium text-blue-600">
                {project.status}
              </p>
            </div>
          ))}

        </div>

      )}

    </section>
  );
}