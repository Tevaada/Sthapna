import { LayoutGrid, List } from "lucide-react";

export default function ViewToggle({ value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex shrink-0 rounded-md border border-border bg-surface p-1">
      {[["grid", "Grid", LayoutGrid], ["list", "List", List]].map(([mode, name, Icon]) => (
        <button
          key={mode}
          type="button"
          aria-pressed={value === mode}
          onClick={() => onChange(mode)}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium ${value === mode ? "bg-primary-soft text-primary" : "text-foreground hover:bg-neutral-soft"}`}
        >
          <Icon size={16} aria-hidden="true" />
          {name}
        </button>
      ))}
    </div>
  );
}
