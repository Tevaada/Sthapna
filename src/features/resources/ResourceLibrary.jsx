"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ExternalLink, FileText, Link2, Pencil, Plus, Upload } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/form/Input";
import { Modal } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";
import { formatAttachmentSize } from "@/features/tasks/utils/taskAttachment";
import {
  RESOURCE_CATEGORIES, RESOURCE_EXTENSIONS, RESOURCE_LIMITS, resourceCategoryLabel,
  resourceExtension, resourceFileMetadata, resourceHref,
} from "./resourceModel";
import { listResources, openResource, subscribeResources, writeResource } from "./resourceService";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const selectStyle = "min-h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground";
const displayType = (item) => item.kind === "file" ? `${resourceExtension(item.file.name).toUpperCase()} · ${formatAttachmentSize(item.file.size)}` : "External link";

function startDownload(blob, name) {
  const url = URL.createObjectURL(new Blob([blob], { type: "application/octet-stream" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  try {
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export default function ResourceLibrary(props) {
  const { user } = useAuth();
  const { getWorkspaceById, error } = useWorkspaces();
  const scope = getWorkspaceById(props.workspaceId);
  if (!user || !scope || error) return <p role="status" className="p-4 text-sm">Resource access is unavailable.</p>;
  return <Library key={JSON.stringify([user.id, props.workspaceId])} {...props} user={user} membership={scope.membership} />;
}

function Library({ workspaceId, user, membership, category, initialResourceId }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [generation, setGeneration] = useState(0);
  const [snapshot, setSnapshot] = useState(null);
  const [selectedId, setSelectedId] = useState(initialResourceId);
  const [editor, setEditor] = useState(null);
  const [deletion, setDeletion] = useState(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(null);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const active = useRef(false);
  const writePending = useRef(false);
  const openPending = useRef(false);
  const search = useRef(null);
  const trigger = useRef(null);

  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    function refresh(workspace) {
      if (typeof workspace !== "string" || workspace === workspaceId) setGeneration((value) => value + 1);
    }
    const unsubscribe = subscribeResources(refresh);
    window.addEventListener("focus", refresh);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", refresh);
    };
  }, [workspaceId]);

  useEffect(() => {
    let current = true;
    listResources(user, workspaceId).then((result) => {
      if (current) setSnapshot({ ...result, membership });
    }, (error) => {
      if (current) setSnapshot({ error: error.message, membership });
    });
    return () => { current = false; };
  }, [workspaceId, user, membership, generation]);

  const data = snapshot?.membership === membership ? snapshot : null;
  const canManage = Boolean(data?.canManage);
  const items = data?.resources ?? [];
  const term = query.trim().toLowerCase();
  const visible = items.filter((item) => (category === "all" || item.category === category) &&
    [item.title, item.file?.name ?? ""].some((text) => text.toLowerCase().includes(term)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const selected = items.find((item) => item.id === selectedId);

  function assertActive() {
    if (!active.current) throw new Error("Resource access changed during the operation.");
  }

  function restoreFocus() {
    requestAnimationFrame(() => {
      if (!active.current) return;
      const target = trigger.current?.isConnected ? trigger.current : search.current;
      target?.focus({ preventScroll: true });
    });
  }

  function closeDetails() {
    setSelectedId(null);
    setActionError("");
    restoreFocus();
  }

  function startEditor(item, event) {
    trigger.current = event.currentTarget;
    setFormError("");
    setNotice("");
    setEditor(item ? {
      id: item.id, action: "edit", title: item.title, category: item.category,
      kind: item.kind, url: item.url ?? "", storedFile: item.file,
      expectedUpdatedAt: item.updatedAt,
    } : {
      id: crypto.randomUUID(), action: "create", kind: "file",
      title: "", category: category === "all" ? "brief" : category, url: "", file: null,
    });
  }

  function closeEditor() {
    setEditor(null);
    setFormError("");
    restoreFocus();
  }

  function changeEditor(changes) {
    setEditor((current) => ({ ...current, ...changes }));
    setFormError("");
  }

  async function save(command) {
    if (writePending.current || !canManage) return;
    writePending.current = true;
    setBusy(true);
    setFormError("");
    setNotice("");
    try {
      await writeResource(user, workspaceId, command, assertActive);
      if (!active.current) return;
      setEditor(null);
      setDeletion(null);
      if (selectedId === command.id && command.action === "delete") setSelectedId(null);
      setNotice(command.action === "delete" ? "Resource deleted." : command.action === "edit" ? "Changes saved." : "Resource added.");
      restoreFocus();
    } catch (error) {
      if (active.current) setFormError(error.message);
    } finally {
      writePending.current = false;
      if (active.current) setBusy(false);
    }
  }

  async function activate(item) {
    if (openPending.current) return;
    openPending.current = true;
    setOpening(item.id);
    setActionError("");
    let popup;
    try {
      if (item.kind === "link") {
        popup = window.open("about:blank", "_blank");
        if (!popup) throw new Error("Allow pop-ups to open this resource link.");
        popup.opener = null;
      }
      const { record, blob } = await openResource(user, workspaceId, item.id, { download: true, assertActive });
      if (record.kind === "file") startDownload(blob, record.file.name);
      else if (popup) {
        const anchor = popup.document.createElement("a");
        anchor.href = record.url;
        anchor.rel = "noreferrer";
        popup.document.body.append(anchor);
        anchor.click();
      }
    } catch (error) {
      popup?.close();
      if (active.current) setActionError(error.message);
    } finally {
      openPending.current = false;
      if (active.current) setOpening(null);
    }
  }

  function chooseFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      resourceFileMetadata(file);
      changeEditor({ file });
    } catch (error) {
      setEditor((current) => ({ ...current, file: null }));
      setFormError(error.message);
    } finally {
      event.target.value = "";
    }
  }

  const displayFile = editor?.file ?? editor?.storedFile;
  const editMode = editor?.action === "edit";
  const activateLabel = (item) => item.kind === "file" ? "Download" : "Open link";

  return (
    <PageContainer>
      <div className="mx-auto min-w-0 max-w-5xl space-y-4">
        <div className="flex min-w-0 flex-wrap items-end justify-between gap-2">
          <Input ref={search} type="search" aria-label="Search resources" placeholder="Search resources" value={query} onChange={(event) => setQuery(event.target.value)} />
          <label className="min-w-0 lg:hidden">
            <span className="sr-only">Resource category</span>
            <select aria-label="Resource category" value={category} className={selectStyle} onChange={(event) => router.push(resourceHref(workspaceId, event.target.value))}>
              <option value="all">All resources</option>
              {RESOURCE_CATEGORIES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {canManage && <Button icon={Plus} onClick={(event) => startEditor(null, event)}>Add resource</Button>}
        </div>
        {notice && <p role="status" className="text-sm text-success">{notice}</p>}
        {actionError && !selectedId && <p role="alert" className="text-sm text-danger">{actionError}</p>}
        {data?.error ? (
          <Card role="alert" className="flex flex-wrap items-center gap-3 p-card text-sm">
            <p>{data.error}</p><Button size="sm" variant="outline" onClick={() => setGeneration((value) => value + 1)}>Try again</Button>
          </Card>
        ) : !data ? <Card role="status" className="p-card text-sm">Loading resources…</Card> : (
          <Card>
            {visible.length ? (
              <>
                <div className="hidden grid-cols-[minmax(0,1fr)_7rem_7rem] gap-2 border-b border-border px-4 py-3 text-xs font-medium text-muted sm:grid">
                  <span>Name</span><span>Added</span><span className="sr-only">Actions</span>
                </div>
                <ul className="divide-y divide-border">
                  {visible.map((item) => {
                    const Icon = item.kind === "file" ? FileText : Link2;
                    const ActionIcon = item.kind === "file" ? Download : ExternalLink;
                    return (
                      <li key={item.id} className="relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 hover:bg-primary-soft/40 sm:grid-cols-[minmax(0,1fr)_7rem_7rem] sm:px-4">
                        <button type="button" className="flex min-w-0 items-center gap-2 text-left after:absolute after:inset-0 focus-visible:outline-primary sm:gap-3"
                          onClick={(event) => { trigger.current = event.currentTarget; setActionError(""); setSelectedId(item.id); }}>
                          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary"><Icon size={17} aria-hidden="true" /></span>
                          <span className="min-w-0">
                            <span className="block wrap-break-word text-sm font-semibold">{item.title}</span>
                            <span className="block wrap-break-word text-xs text-muted">{displayType(item)}{item.file ? ` · ${item.file.name}` : ""}</span>
                            <time className="block text-xs text-muted sm:hidden" dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time>
                          </span>
                        </button>
                        <time className="hidden text-xs text-muted sm:block" dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time>
                        <div className="relative z-10 flex flex-wrap justify-end gap-1">
                          <Button variant="outline" size="sm" disabled={opening !== null} aria-label={`${activateLabel(item)} ${item.title}`} onClick={() => void activate(item)}><ActionIcon size={15} aria-hidden="true" /></Button>
                          {canManage && <Button variant="outline" size="sm" aria-label={`Edit ${item.title}`} onClick={(event) => startEditor(item, event)}><Pencil size={15} aria-hidden="true" /></Button>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : <p className="p-card text-sm text-muted">{term ? "No matching resources." : "No resources in this category."}</p>}
          </Card>
        )}
      </div>
      <Modal open={Boolean(selectedId)} onClose={closeDetails} title={selected?.title ?? "Resource details"}>
        {selected ? (
          <div className="min-w-0 space-y-3">
            <Badge variant="primary">{resourceCategoryLabel(selected.category)}</Badge>
            <p className="wrap-break-word text-sm">{displayType(selected)}{selected.file ? ` · ${selected.file.name}` : ""}</p>
            <p className="text-sm text-muted">{selected.authorName} · <time dateTime={selected.createdAt}>{dateFormat.format(new Date(selected.createdAt))}</time></p>
            {selected.url && <p className="wrap-break-word text-sm">{selected.url}</p>}
            {actionError && <p role="alert" className="text-sm text-danger">{actionError}</p>}
            <Button disabled={opening !== null} onClick={() => void activate(selected)}>{activateLabel(selected)}</Button>
          </div>
        ) : <p role="status" className="text-sm text-muted">{data ? "This resource is unavailable." : "Loading resource…"}</p>}
      </Modal>
      <Modal open={Boolean(editor && canManage && !deletion)} onClose={closeEditor} dismissalLocked={busy} title={editMode ? "Edit resource" : "Add resource"}>
        {editor && (
          <form className="min-w-0 space-y-3" onSubmit={(event) => { event.preventDefault(); void save(editor); }}>
            <Input label="Title" value={editor.title} disabled={busy} required maxLength={RESOURCE_LIMITS.title} onChange={(event) => changeEditor({ title: event.target.value })} />
            <label className="block space-y-1 text-sm font-medium">
              <span>Category</span>
              <select value={editor.category} disabled={busy} className={selectStyle} onChange={(event) => changeEditor({ category: event.target.value })}>
                {RESOURCE_CATEGORIES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            {!editMode && <label className="block space-y-1 text-sm font-medium">
              <span>Type</span>
              <select value={editor.kind} disabled={busy} className={selectStyle} onChange={(event) => changeEditor({ kind: event.target.value })}>
                <option value="file">File</option><option value="link">External link</option>
              </select>
            </label>}
            {editor.kind === "link" ? (
              <Input label="URL" type="url" value={editor.url} disabled={busy} required maxLength={RESOURCE_LIMITS.url} onChange={(event) => changeEditor({ url: event.target.value })} />
            ) : editMode ? (
              <p className="wrap-break-word text-sm text-muted">{displayFile.name} · {formatAttachmentSize(displayFile.size)}</p>
            ) : (
              <label className="relative flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed border-primary/50 bg-primary-soft/40 p-4 text-center text-sm focus-within:ring-2 focus-within:ring-primary">
                <input type="file" aria-label="Choose file" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" disabled={busy}
                  accept={RESOURCE_EXTENSIONS.map((extension) => `.${extension}`).join(",")} onChange={chooseFile} />
                <Upload size={18} aria-hidden="true" />
                <span className="max-w-full wrap-break-word font-medium">{displayFile?.name ?? "Choose file"}</span>
                <span className="text-xs text-muted">{displayFile ? formatAttachmentSize(displayFile.size) : "Maximum 10 MiB"}</span>
              </label>
            )}
            {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>{editMode ? "Save changes" : "Add resource"}</Button>
              {editMode && <Button variant="danger" disabled={busy} onClick={() => { setFormError(""); setDeletion(editor); }}>Delete resource</Button>}
            </div>
          </form>
        )}
      </Modal>
      <Modal open={Boolean(deletion && canManage)} onClose={() => { setDeletion(null); setFormError(""); }} dismissalLocked={busy} title="Delete resource?">
        <div className="space-y-3">
          <p className="wrap-break-word text-sm">{deletion?.title} will be removed from this workspace.</p>
          {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={() => { setDeletion(null); setFormError(""); }}>Cancel</Button>
            <Button variant="danger" disabled={busy} onClick={() => void save({ ...deletion, action: "delete" })}>Delete resource</Button>
          </div>
        </div>
      </Modal>
    </PageContainer>
  );
}
