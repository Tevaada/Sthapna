"use client";

import { useEffect, useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { WORKSPACE_PROJECT_CHANGE_EVENT } from "@/features/projects/storage/projectStorage";

export default function TaskAssigneePicker({ projectId, selected, onChange, loadAssignees, disabled }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [snapshot, setSnapshot] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!projectId) return;
    let request = 0;
    function load() {
      const current = ++request;
      loadAssignees(projectId).then(
        (members) => { if (current === request) setSnapshot({ members }); },
        () => { if (current === request) setSnapshot({ error: true }); }
      );
    }
    load();
    window.addEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      request++;
      window.removeEventListener(WORKSPACE_PROJECT_CHANGE_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [projectId, loadAssignees, retry]);

  const members = snapshot?.members ?? [];
  const search = query.trim().toLowerCase();
  const visible = members.filter(({ name, email }) =>
    name.toLowerCase().includes(search) || email.toLowerCase().includes(search)
  );
  const eligible = new Set(members.map(({ id }) => id));
  const unavailable = snapshot?.members && selected.some((memberId) => !eligible.has(memberId));

  return (
    <div className="min-w-0 space-y-1.5">
      <span id={id + "-label"} className="block text-sm font-medium">Assign to <span className="font-normal text-muted">(optional)</span></span>
      <button type="button" disabled={disabled || !projectId} aria-labelledby={id + "-label " + id + "-value"}
        aria-expanded={open} aria-controls={id + "-options"} onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-left text-sm focus-visible:outline-primary disabled:opacity-60">
        <span id={id + "-value"}>{projectId ? (selected.length ? `${selected.length} selected` : "Select project members") : "Select a project first"}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {unavailable && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-warning-soft p-2 text-sm">
          <p role="status">Some selected members are no longer eligible.</p>
          <Button type="button" size="sm" variant="outline" disabled={disabled}
            onClick={() => onChange(selected.filter((memberId) => eligible.has(memberId)))}>
            Remove unavailable members
          </Button>
        </div>
      )}
      <div id={id + "-options"} hidden={!open} className="space-y-2 rounded-lg border border-border bg-surface p-2">
        {!snapshot ? <p role="status" className="p-2 text-sm text-muted">Loading project members…</p> :
          snapshot.error ? <div className="flex flex-wrap items-center justify-between gap-2 p-2">
            <p role="alert" className="text-sm text-danger">Could not load project members.</p>
            <Button type="button" size="sm" variant="outline" disabled={disabled}
              onClick={() => { setSnapshot(null); setRetry(retry + 1); }}>Try again</Button>
          </div> : !members.length ? <p className="p-2 text-sm text-muted">No eligible project members.</p> : (
            <>
              <input type="search" aria-label="Search project members" placeholder="Search project members"
                value={query} onChange={(event) => setQuery(event.target.value)} disabled={disabled}
                onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
                className="w-full rounded-md border border-border px-2 py-1.5 text-sm focus-visible:outline-primary" />
              <fieldset disabled={disabled} className="min-w-0 max-h-40 space-y-1 overflow-y-auto">
                <legend className="sr-only">Eligible project members</legend>
                {!visible.length && <p className="p-2 text-sm text-muted">No matching members.</p>}
                {visible.map((member) => {
                  const checked = selected.includes(member.id);
                  return (
                    <label key={member.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-primary-soft">
                      <input type="checkbox" checked={checked} className="size-4 shrink-0 accent-primary"
                        onChange={() => onChange(checked ? selected.filter((id) => id !== member.id) : [...selected, member.id])} />
                      <span aria-hidden="true"><Avatar size="xs" src={member.avatar} name={member.name} /></span>
                      <span className="min-w-0 wrap-break-word text-sm">{member.name}</span>
                    </label>
                  );
                })}
              </fieldset>
            </>
          )}
      </div>
    </div>
  );
}
