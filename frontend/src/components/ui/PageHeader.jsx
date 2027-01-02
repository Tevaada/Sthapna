export default function PageHeader({
  title,
  description,
  children,
}) {
  return (
    <div
      className="
        mb-6 flex flex-col gap-4
        @lg:mb-8
        @lg:flex-row
        @lg:items-center
        @lg:justify-between
      "
    >
      {/* Page Information */}

      <div className="min-w-0">
        <h1
          className="
            wrap-break-word
            text-2xl font-bold
            leading-tight text-foreground
            @lg:text-3xl
          "
        >
          {title}
        </h1>

        {description && (
          <p className="mt-2 wrap-break-word text-sm leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>

      {/* Page Actions */}

      {children && (
        <div
          className="
            flex flex-wrap items-center gap-3
            @lg:shrink-0
          "
        >
          {children}
        </div>
      )}
    </div>
  );
}
