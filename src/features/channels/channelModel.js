export const CHANNELS = [
  ["announcements", "Announcements"],
  ["general", "general"],
  ["questions-and-help", "questions-and-help"],
];

export const CHANNEL_LIMITS = { body: 2000, title: 100, page: 30 };
export const channelEvent = "sthapna-channels-change";
export const isChannel = (value) => CHANNELS.some(([id]) => id === value);

export function channelHref(workspaceId, channel = "announcements", post) {
  const query = new URLSearchParams({ channel });
  if (post) query.set("post", post);
  return `/workspaces/${encodeURIComponent(workspaceId)}/channels?${query}`;
}

export function validateContent(channel, input) {
  const body = typeof input?.body === "string" ? input.body.trim() : "";
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!body || body.length > CHANNEL_LIMITS.body) throw new Error(`Enter a message of 1 to ${CHANNEL_LIMITS.body} characters.`);
  if (channel === "announcements" && (!title || title.length > CHANNEL_LIMITS.title)) {
    throw new Error(`Enter a title of 1 to ${CHANNEL_LIMITS.title} characters.`);
  }
  return { body, title: channel === "announcements" ? title : "" };
}

const isId = (value) => typeof value === "string" && value.length > 0 && value.length <= 128;
const isTimestamp = (value) => typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;

export function validateChannelRecords(workspaceId, records) {
  if (!isId(workspaceId) || !Array.isArray(records)) throw new Error("Invalid channel storage.");
  const byId = new Map();
  for (const row of records) {
    if (!row || !isId(row.id) || byId.has(row.id) || row.workspaceId !== workspaceId ||
      !isChannel(row.channel) || !isId(row.authorId) || !isTimestamp(row.createdAt) ||
      (row.editedAt !== null && (!isTimestamp(row.editedAt) || row.editedAt < row.createdAt)) ||
      (row.deletedAt !== null && (!isTimestamp(row.deletedAt) || row.deletedAt < row.createdAt)) ||
      (row.replyTo !== null && !isId(row.replyTo)) || typeof row.pinned !== "boolean") {
      throw new Error("Invalid channel record.");
    }
    if (row.channel === "announcements" ? row.replyTo !== null || row.deletedAt !== null : row.title !== "" || row.pinned) {
      throw new Error("Invalid channel relationship.");
    }
    if (row.deletedAt) {
      if (row.body !== "" || row.replyTo !== null) throw new Error("Invalid deleted message.");
    } else {
      const content = validateContent(row.channel, row);
      if (row.body !== content.body || row.title !== content.title) throw new Error("Invalid stored content.");
    }
    if (row.replyTo !== null) {
      const target = byId.get(row.replyTo);
      if (!target || target.channel !== row.channel || target.createdAt > row.createdAt) {
        throw new Error("Invalid message reply reference.");
      }
    }
    byId.set(row.id, row);
  }
}
