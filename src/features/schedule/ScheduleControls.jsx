import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { Check, ChevronDown } from "lucide-react";
import { Dropdown, DropdownItem } from "@/components/ui/overlay";

export function ScheduleFilter({ label, options, value, onChange }) {
  const selected = options.find(([id]) => id === value)?.[1] ?? options[0][1];
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium">{label}</p>
      <Dropdown label={`${label}: ${selected}`} align="left"
        className="w-full min-w-0 [&>button]:min-h-10 [&>button]:w-full [&>button]:border [&>button]:border-border [&>button]:bg-surface [&>button]:px-3"
        contentClassName="max-h-56 w-full min-w-0 overflow-y-auto rounded-lg"
        trigger={<span className="flex w-full min-w-0 items-center justify-between gap-2 text-left text-[0.8125rem] text-foreground">
          <span className="truncate">{selected}</span>
          <ChevronDown size={16} className="shrink-0 text-muted" aria-hidden="true" />
        </span>}>
        {options.map(([id, name]) => (
          <DropdownItem key={id} current={id === value}
            className={`text-[0.8125rem] ${id === value ? "bg-primary-soft font-semibold text-primary" : ""}`}
            onClick={() => onChange(id)}>
            <span className="flex min-w-0 items-center justify-between gap-2">
              <span className="wrap-break-word">{name}</span>
              {id === value && <Check size={15} className="shrink-0" aria-hidden="true" />}
            </span>
          </DropdownItem>
        ))}
      </Dropdown>
    </div>
  );
}

export function WorkspaceFilter({ workspaces, value, onChange }) {
  return (
    <ScheduleFilter label="Workspace" value={value} onChange={onChange}
      options={[["all", "All workspaces"], ...workspaces.map(({ workspace }) => [workspace.id, workspace.name])]} />
  );
}

export function FilterPanel({ children }) {
  return <aside aria-label="Filters" className="w-full space-y-4 overflow-y-auto border-r border-border bg-surface p-4">{children}</aside>;
}

export function ScheduleState({ error, retry, children }) {
  return (
    <Card role={error ? "alert" : "status"} className="flex flex-wrap items-center gap-3 p-card text-sm">
      <p>{children}</p>
      {error && <Button type="button" variant="outline" size="sm" onClick={retry}>Try again</Button>}
    </Card>
  );
}
