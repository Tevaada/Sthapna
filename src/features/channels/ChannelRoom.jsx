"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Hash, Pencil, Pin, Reply, Send, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import Input from "@/components/ui/form/Input";
import Textarea from "@/components/ui/form/Textarea";
import { Modal } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";
import { CHANNELS, CHANNEL_LIMITS, channelHref } from "./channelModel";
import { listChannels, subscribeChannels, writeChannelPost } from "./channelService";

const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const nameOf = (row) => row.author?.name ?? "Workspace member";
const emptyRows = [];

function Post({ row, quoted, canManage, announcement, onReply, onEdit, onDelete, onPin, disabled }) {
  return (
    <article id={`post-${row.id}`} tabIndex={-1} className={`flex min-w-0 gap-3 rounded-md p-3 focus-visible:ring-2 focus-visible:ring-primary ${announcement ? "border border-border bg-surface" : ""}`}>
      <Avatar name={nameOf(row)} src={row.author?.avatar} size="sm" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-sm font-semibold">{nameOf(row)}</span>
          <time dateTime={row.createdAt} className="text-xs text-muted">{announcement ? dayFormat.format(new Date(row.createdAt)) : timeFormat.format(new Date(row.createdAt))}</time>
          {row.editedAt && <span className="text-xs text-muted">Edited</span>}
          {row.pinned && <span className="inline-flex items-center gap-1 text-xs text-primary"><Pin size={12} />Pinned</span>}
        </div>
        {row.title && <h3 className="wrap-break-word font-semibold">{row.title}</h3>}
        {quoted && (
          <blockquote className="truncate rounded-md border-l-2 border-primary/40 bg-primary-soft px-2 py-1 text-xs text-muted">
            {quoted.deletedAt ? "Original message deleted" : `${nameOf(quoted)} · ${quoted.body.slice(0, 120)}`}
          </blockquote>
        )}
        <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">{row.body}</p>
        <div className="flex flex-wrap gap-1">
          {!announcement && <Button variant="ghost" size="sm" disabled={disabled} icon={Reply} onClick={() => onReply(row)}>Reply</Button>}
          {canManage && (
            <>
              <Button variant="ghost" size="sm" disabled={disabled} icon={Pencil} onClick={() => onEdit(row)}>Edit</Button>
              {announcement && <Button variant="ghost" size="sm" disabled={disabled} icon={Pin} onClick={() => onPin(row)}>{row.pinned ? "Unpin" : "Pin"}</Button>}
              <Button variant="ghost" size="sm" disabled={disabled} icon={Trash2} onClick={() => onDelete(row)}>Delete</Button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ChannelRoom(props) {
  const { user } = useAuth();
  const { getWorkspaceById, error } = useWorkspaces();
  const access = getWorkspaceById(props.workspaceId);
  if (!user || !access || error) return <p role="status" className="p-4 text-sm">Channel access is unavailable.</p>;
  return <ChannelScope key={JSON.stringify([user.id, props.workspaceId, access.membership.id])} {...props} user={user} membership={access.membership} />;
}

function ChannelScope(props) {
  const [drafts, setDrafts] = useState({});
  const { channel } = props;
  return <Room key={channel} {...props} draft={drafts[channel]?.text ?? ""} reply={drafts[channel]?.reply ?? null}
    onDraftChange={(change) => setDrafts((current) => ({
      ...current, [channel]: { ...current[channel], ...change },
    }))} />;
}

function Room({ user, workspaceId, channel, post, membership, draft, reply, onDraftChange }) {
  const setDraft = (text) => onDraftChange({ text });
  const setReply = (reply) => onDraftChange({ reply });
  const router = useRouter();
  const announcement = channel === "announcements";
  const label = CHANNELS.find(([id]) => id === channel)[1];
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(CHANNEL_LIMITS.page);
  const [editor, setEditor] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [writeError, setWriteError] = useState("");
  const active = useRef(false);
  const pending = useRef(false);
  const composer = useRef(null);
  const feed = useRef(null);
  const scroll = useRef({ bottom: true });
  const focusedPost = useRef(null);
  const composing = useRef(false);
  const createId = useRef(null);

  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1);
    const unsubscribe = subscribeChannels(refresh);
    window.addEventListener("focus", refresh);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    let current = true;
    Promise.resolve().then(() => listChannels(user, workspaceId, channel)).then((result) => {
      if (current) setData({ ...result, membership });
    }, (error) => {
      if (current) setData({ error: error.message, membership });
    });
    return () => { current = false; };
  }, [user, workspaceId, channel, membership, version]);

  const current = data?.membership === membership ? data : null;
  const rows = current?.rows ?? emptyRows;
  const owner = current?.canPublish;
  const byId = new Map(rows.map((row) => [row.id, row]));
  const all = rows.filter((row) => !row.deletedAt && `${row.title} ${row.body} ${nameOf(row)}`.toLowerCase().includes(query.trim().toLowerCase()));
  const ordered = announcement ? [...all].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt)) : all;
  const postIndex = post ? ordered.findIndex((row) => row.id === post) : -1;
  const visible = announcement ? ordered.slice(0, Math.max(limit, postIndex + 1)) : ordered.slice(-limit);

  useLayoutEffect(() => {
    const node = feed.current;
    if (!node) return;
    if (post && focusedPost.current !== post) {
      const target = document.getElementById(`post-${post}`);
      if (target && node.contains(target)) {
        focusedPost.current = post;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "nearest" });
      }
    } else if (!announcement) {
      if (scroll.current.prepend !== undefined) {
        node.scrollTop = node.scrollHeight - scroll.current.prepend;
        delete scroll.current.prepend;
      } else if (scroll.current.bottom) {
        node.scrollTop = node.scrollHeight;
      }
    }
  }, [rows, limit, post, announcement]);

  async function save(command, onSuccess) {
    if (pending.current || !current?.rows) return;
    pending.current = true;
    setBusy(true);
    setWriteError("");
    try {
      await writeChannelPost(user, workspaceId, channel, command, () => {
        if (!active.current) throw new Error("The channel changed before the write was confirmed.");
      });
      if (active.current) onSuccess?.();
    } catch (error) {
      if (active.current) setWriteError(error.message);
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  }

  function sendMessage(event) {
    event.preventDefault();
    if (pending.current || !draft.trim() || composing.current) return;
    createId.current ??= crypto.randomUUID();
    void save({ id: createId.current, action: "create", body: draft, replyTo: reply?.id }, () => {
      createId.current = null;
      setDraft("");
      setReply(null);
      composer.current?.focus();
    });
  }

  function openEditor(row = null) {
    setWriteError("");
    setEditor(row ? { id: row.id, title: row.title, body: row.body, edit: true } :
      { id: crypto.randomUUID(), title: "", body: "", pinned: false });
  }

  function more() {
    const node = feed.current;
    if (!announcement && node) scroll.current.prepend = node.scrollHeight - node.scrollTop;
    setLimit((value) => value + CHANNEL_LIMITS.page);
  }

  const retry = () => setVersion((value) => value + 1);
  return (
    <section className="mx-auto flex h-full min-h-0 w-full flex-col px-3 sm:px-5" aria-label={label}>
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border py-2">
        <h2 className="flex min-w-0 flex-1 items-center gap-2 wrap-break-word font-semibold">
          {announcement ? <Bell size={17} aria-hidden="true" /> : <Hash size={17} aria-hidden="true" />}{label}
        </h2>
        {announcement && owner && <Button size="sm" onClick={() => openEditor()}>New announcement</Button>}
        <label className="sr-only" htmlFor="channel-select">Channel</label>
        <select id="channel-select" value={channel} onChange={(event) => router.push(channelHref(workspaceId, event.target.value))}
          className="min-h-9 min-w-0 rounded-md border border-border bg-surface px-2 text-xs lg:hidden">
          {CHANNELS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <Input type="search" aria-label={announcement ? "Search announcements" : "Search messages"} placeholder={announcement ? "Search announcements" : "Search messages"}
          value={query} onChange={(event) => { setQuery(event.target.value); setLimit(CHANNEL_LIMITS.page); }} />
      </header>
      <div ref={feed} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain py-3" aria-label={announcement ? "Announcements" : "Messages"}
        onScroll={(event) => {
          const node = event.currentTarget;
          scroll.current.bottom = node.scrollHeight - node.scrollTop - node.clientHeight < 32;
        }}>
        {current?.error ? (
          <div role="alert" className="space-y-2 text-sm"><p>{current.error}</p><Button variant="outline" size="sm" onClick={retry}>Try again</Button></div>
        ) : !current ? <p role="status" className="text-sm text-muted">Loading channel…</p>
          : !visible.length ? <p className="py-5 text-sm text-muted">{query ? "No matching posts." : announcement ? "No announcements yet." : "No messages yet."}</p>
          : <>
            {!announcement && visible.length < ordered.length && <Button variant="outline" size="sm" onClick={more}>Load earlier messages</Button>}
            {visible.map((row, index) => {
              const day = dayFormat.format(new Date(row.createdAt));
              const showDate = !announcement && (index === 0 ||
                day !== dayFormat.format(new Date(visible[index - 1].createdAt)));
              return (
                <div key={row.id}>
                  {showDate && <p className="my-2 text-center text-xs font-medium text-muted">{day}</p>}
                  <Post row={row} quoted={byId.get(row.replyTo)} announcement={announcement}
                    canManage={announcement ? owner : row.authorId === user.id} disabled={busy}
                    onReply={(item) => { createId.current = null; setReply(item); composer.current?.focus(); }}
                    onEdit={openEditor} onDelete={(item) => { setWriteError(""); setConfirmation(item); }}
                    onPin={(item) => void save({ id: item.id, action: "pin", pinned: !item.pinned })} />
                </div>
              );
            })}
            {announcement && visible.length < ordered.length && <Button variant="outline" size="sm" onClick={more}>Load more announcements</Button>}
          </>}
        {current?.rows && post && !byId.has(post) && <p role="status" className="text-sm text-muted">This announcement is unavailable.</p>}
      </div>
      {writeError && !editor && !confirmation && <p role="alert" className="py-2 text-sm text-danger">{writeError}</p>}
      {!announcement && (
        <form onSubmit={sendMessage} className="shrink-0 space-y-2 border-t border-border bg-background py-3">
          {reply && <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
            <span className="min-w-0 flex-1 truncate">Replying to {nameOf(reply)} · {byId.get(reply.id)?.deletedAt ? "Original message deleted" : reply.body}</span>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => { createId.current = null; setReply(null); }}>Cancel reply</Button>
          </div>}
          <div className="flex items-end gap-2">
            <textarea ref={composer} aria-label="Message" placeholder="Write a message" rows={2} maxLength={CHANNEL_LIMITS.body} value={draft} readOnly={busy}
              onChange={(event) => { createId.current = null; setDraft(event.target.value); }}
              onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !composing.current && event.keyCode !== 229) {
                  event.preventDefault();
                  event.currentTarget.form.requestSubmit();
                }
              }}
              className="block min-w-0 flex-1 resize-y rounded-md border border-border bg-surface p-2 text-sm" />
            <Button type="submit" size="sm" icon={Send} disabled={busy || !current?.rows || !draft.trim()}>Send</Button>
          </div>
        </form>
      )}
      <Modal open={Boolean(editor)} title={editor?.edit ? "Edit post" : "New announcement"} onClose={() => setEditor(null)} dismissalLocked={busy}>
        {editor && (
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            void save({ ...editor, action: editor.edit ? "edit" : "create" }, () => setEditor(null));
          }}>
            {announcement && <Input label="Title" required maxLength={CHANNEL_LIMITS.title} disabled={busy} value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} />}
            <Textarea label={announcement ? "Announcement" : "Message"} required maxLength={CHANNEL_LIMITS.body} disabled={busy} value={editor.body}
              onChange={(event) => setEditor({ ...editor, body: event.target.value })} />
            {announcement && !editor.edit && <label className="flex gap-2 text-sm"><input type="checkbox" checked={editor.pinned} disabled={busy} onChange={(event) => setEditor({ ...editor, pinned: event.target.checked })} />Pin announcement</label>}
            {writeError && <p className="text-sm text-danger" role="alert">{writeError}</p>}
            <Button type="submit" disabled={busy}>{editor.edit ? "Save changes" : "Publish announcement"}</Button>
          </form>
        )}
      </Modal>
      <Modal open={Boolean(confirmation)} title={announcement ? "Delete announcement?" : "Delete message?"} onClose={() => setConfirmation(null)} dismissalLocked={busy}>
        <div className="space-y-3">
          <p className="text-sm">Delete this post from the channel?</p>
          {writeError && <p className="text-sm text-danger" role="alert">{writeError}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setConfirmation(null)}>Cancel</Button>
            <Button variant="danger" disabled={busy} onClick={() => void save({ id: confirmation.id, action: "delete" }, () => setConfirmation(null))}>Delete post</Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
