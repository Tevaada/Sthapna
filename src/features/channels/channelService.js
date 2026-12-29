import { requireAuthenticatedUser, getPublicUsersByIds } from "@/features/auth/services/authService";
import { withWorkspaceProjectReadLock } from "@/features/projects/storage/projectStorage";
import { getUserWorkspacesSnapshot } from "@/features/workspaces/services/workspaceService";
import { readWorkspaceData } from "@/features/workspaces/services/workspaceStorage";
import { accessChannelRecords, pruneChannelWorkspaces } from "./channelStorage";
import { CHANNELS, channelEvent, channelHref, isChannel, validateContent } from "./channelModel";

function access(user, id) {
  requireAuthenticatedUser(user);
  const result = getUserWorkspacesSnapshot(user).find(({ workspace }) => workspace.id === id);
  if (!result) throw new Error("Workspace channel access is unavailable.");
  return result;
}

function broadcast() {
  window.dispatchEvent(new Event(channelEvent));
  if (typeof BroadcastChannel === "function") {
    try {
      const channel = new BroadcastChannel(channelEvent);
      channel.postMessage(null);
      channel.close();
    } catch {
      // The committed data can still be refreshed on focus.
    }
  }
}

export function subscribeChannels(refresh) {
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(channelEvent) : null;
  if (channel) channel.onmessage = refresh;
  window.addEventListener(channelEvent, refresh);
  return () => {
    channel?.close();
    window.removeEventListener(channelEvent, refresh);
  };
}

export function listChannels(user, workspaceId, channel) {
  if (!isChannel(channel)) throw new Error("Unknown channel.");
  return withWorkspaceProjectReadLock(async () => {
    const { workspace, membership } = access(user, workspaceId);
    const records = await accessChannelRecords(workspaceId);
    access(user, workspaceId);
    const rows = records.filter((row) => row.channel === channel);
    const authors = new Map(getPublicUsersByIds([...new Set(rows.map((row) => row.authorId))]).map((person) => [person.id, person]));
    return {
      channels: CHANNELS.map(([id, name]) => ({ id, name, workspaceId })),
      canPublish: membership.role === "owner" && workspace.ownerId === user.id,
      rows: rows.map((row) => ({
        ...row,
        author: authors.has(row.authorId) ? { name: authors.get(row.authorId).fullName, avatar: authors.get(row.authorId).avatar } : null,
      })),
    };
  });
}

export async function writeChannelPost(user, workspaceId, channel, command, assertActive) {
  if (!isChannel(channel)) throw new Error("Unknown channel.");
  const announcement = channel === "announcements";
  await withWorkspaceProjectReadLock(async () => {
    access(user, workspaceId);
    await accessChannelRecords(workspaceId, (rows) => {
      const { workspace, membership } = access(user, workspaceId);
      assertActive?.();
      if (announcement && (membership.role !== "owner" || workspace.ownerId !== user.id)) {
        throw new Error("Only the workspace owner can manage announcements.");
      }
      const previous = rows.find((row) => row.id === command.id);
      const now = new Date().toISOString();
      if (command.action === "create") {
        const text = validateContent(channel, command);
        if (previous) {
          if (previous.authorId === user.id && previous.channel === channel &&
            previous.body === text.body && previous.title === text.title &&
            previous.replyTo === (command.replyTo ?? null) && previous.pinned === Boolean(command.pinned)) return rows;
          throw new Error("This message reference is already in use.");
        }
        if (command.replyTo && (announcement || !rows.some((row) => row.id === command.replyTo && row.channel === channel && !row.deletedAt))) {
          throw new Error("The referenced message is no longer available.");
        }
        return [...rows, {
          id: command.id, workspaceId, channel, authorId: user.id,
          ...text, pinned: announcement && Boolean(command.pinned),
          replyTo: command.replyTo ?? null, createdAt: now, editedAt: null, deletedAt: null,
        }];
      }
      if (!previous || previous.channel !== channel || previous.deletedAt || (!announcement && previous.authorId !== user.id)) {
        throw new Error("You cannot change this post.");
      }
      if (command.action === "delete") {
        return announcement ? rows.filter((row) => row !== previous) :
          rows.map((row) => row === previous ? { ...row, body: "", replyTo: null, deletedAt: now } : row);
      }
      if (command.action === "pin" && announcement) {
        return rows.map((row) => row === previous ? { ...row, pinned: Boolean(command.pinned) } : row);
      }
      if (command.action === "edit") {
        const text = validateContent(channel, command);
        return rows.map((row) => row === previous ? { ...row, ...text, editedAt: now } : row);
      }
      throw new Error("Unknown channel action.");
    });
  });
  broadcast();
}

export function listAnnouncementNotifications(user) {
  return withWorkspaceProjectReadLock(async () => {
    requireAuthenticatedUser(user);
    const accessList = getUserWorkspacesSnapshot(user);
    const { workspaces } = readWorkspaceData();
    await pruneChannelWorkspaces(new Set(workspaces.map(({ id }) => id)));
    const groups = await Promise.all(accessList.map(async ({ workspace, membership }) => {
      const rows = await accessChannelRecords(workspace.id);
      return rows.filter((row) => row.channel === "announcements" && row.authorId !== user.id &&
        Date.parse(row.createdAt) >= Date.parse(membership.joinedAt)).map((row) => ({
        id: JSON.stringify([workspace.id, "announcement", "announcements", row.id]),
        workspace: { id: workspace.id, name: workspace.name },
        title: "New announcement", taskTitle: row.title, projectName: "",
        at: row.createdAt, href: channelHref(workspace.id, "announcements", row.id), dateOnly: false,
      }));
    }));
    requireAuthenticatedUser(user);
    return groups.flat();
  });
}
