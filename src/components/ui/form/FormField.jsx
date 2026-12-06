export default function FormField({
  id,
  label,
  required = false,
  helperText,
  error,
  children,
}) {
  return (
    <div className="flex flex-col gap-1.5">

      {/* Label */}

      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium text-foreground"
        >
          {label}

          {required && (
            <span
              className="ml-1 text-danger"
              aria-hidden="true"
            >
              *
            </span>
          )}
        </label>
      )}

      {/* Form Control */}

      {children}

      {/* Error Message */}

      {error ? (
        <p
          id={`${id}-error`}
          className="text-xs text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : (
        helperText && (
          <p
            id={`${id}-helper`}
            className="text-xs text-muted"
          >
            {helperText}
          </p>
        )
      )}

    </div>
  );
}