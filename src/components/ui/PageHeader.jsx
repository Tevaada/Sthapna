export default function PageHeader({
  title,
  description,
  children,
}) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

      <div>
        <h1 className="text-3xl font-bold leading-tight text-foreground">
          {title}
        </h1>

        {description && (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>

      {children && (
        <div className="flex items-center gap-3">
          {children}
        </div>
      )}

    </div>
  );
}