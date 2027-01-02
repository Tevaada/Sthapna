import { getPublicUsersByIds, requireAuthenticatedUser } from "@/features/auth/services/authService";
import { withWorkspaceProjectReadLock } from "@/features/projects/storage/projectStorage";
import { getUserWorkspacesSnapshot } from "@/features/workspaces/services/workspaceService";
import { readWorkspaceData } from "@/features/workspaces/services/workspaceStorage";
import { resourceDigest, resourceEvent, resourceFields, resourceFileMetadata, resourceUrl } from "./resourceModel";
import { listStoredResources, mutateStoredResource, pruneStoredResources, readStoredResource } from "./resourceStorage";

function access(user, workspaceId, manage = false) {
  requireAuthenticatedUser(user);
  const scope = getUserWorkspacesSnapshot(user).find(({ workspace }) => workspace.id === workspaceId);
  if (!scope) throw new Error("Workspace resource access is unavailable.");
  const canManage = scope.membership.role === "owner" && scope.workspace.ownerId === user.id;
  if (manage && !canManage) throw new Error("Only the workspace owner can manage resources.");
  return canManage;
}

function openChannel() {
  try {
    return typeof BroadcastChannel === "function" ? new BroadcastChannel(resourceEvent) : null;
  } catch {
    return null;
  }
}

export function subscribeResources(refresh) {
  const channel = openChannel();
  if (channel) channel.onmessage = (event) => refresh(event.data);
  const local = (event) => refresh(event.detail);
  window.addEventListener(resourceEvent, local);
  return () => {
    channel?.close();
    window.removeEventListener(resourceEvent, local);
  };
}

function publish(workspaceId) {
  const channel = openChannel();
  try {
    window.dispatchEvent(new CustomEvent(resourceEvent, { detail: workspaceId }));
    channel?.postMessage(workspaceId);
  } catch {
    // The confirmed transaction can still be read on focus.
  } finally {
    channel?.close();
  }
}

export function listResources(user, workspaceId) {
  return withWorkspaceProjectReadLock(async () => {
    const canManage = access(user, workspaceId);
    const { workspaces } = readWorkspaceData();
    await pruneStoredResources(new Set(workspaces.map(({ id }) => id)));
    const records = await listStoredResources(workspaceId);
    access(user, workspaceId);
    const authors = new Map(getPublicUsersByIds([...new Set(records.map(({ authorId }) => authorId))])
      .map(({ id, fullName }) => [id, fullName]));
    return {
      canManage,
      resources: records.map((record) => ({ ...record, authorName: authors.get(record.authorId) ?? "Workspace member" })),
    };
  });
}

export function openResource(user, workspaceId, id, { download = false, assertActive } = {}) {
  return withWorkspaceProjectReadLock(async () => {
    access(user, workspaceId);
    const { record, blob } = await readStoredResource(workspaceId, id, download);
    if (download && record.kind === "file") {
      if (!(blob instanceof Blob) || blob.size !== record.file.size || blob.type !== record.file.type ||
        await resourceDigest(blob) !== record.file.digest) throw new Error("The stored file is missing or damaged.");
    }
    access(user, workspaceId);
    assertActive?.();
    return { record, blob };
  });
}

export async function writeResource(user, workspaceId, command, assertActive) {
  requireAuthenticatedUser(user);
  const fields = command.action === "delete" ? null : resourceFields(command);
  let file = null;
  let blob;
  if (command.action === "create" && command.kind === "file") {
    blob = command.file;
    file = { ...resourceFileMetadata(blob), digest: await resourceDigest(blob) };
  }
  const result = await withWorkspaceProjectReadLock(async () => {
    access(user, workspaceId, true);
    return mutateStoredResource(workspaceId, command.id, (previous) => {
      access(user, workspaceId, true);
      assertActive?.();
      if (command.action === "create") {
        if (!["file", "link"].includes(command.kind)) throw new Error("Choose a resource type.");
        const url = command.kind === "link" ? resourceUrl(command.url) : null;
        if (previous) {
          if (previous.authorId === user.id && previous.kind === command.kind &&
            previous.title === fields.title && previous.category === fields.category &&
            previous.url === url && previous.file?.digest === file?.digest &&
            previous.file?.name === file?.name && previous.file?.type === file?.type) return { record: previous };
          throw new Error("This resource reference is already in use.");
        }
        const now = new Date().toISOString();
        return { record: {
          id: command.id, workspaceId, authorId: user.id, ...fields,
          kind: command.kind, url, file, createdAt: now, updatedAt: now,
        }, blob };
      }
      if (!previous) throw new Error("This resource has been removed.");
      if (previous.updatedAt !== command.expectedUpdatedAt) throw new Error("This resource changed. Reopen it and try again.");
      if (command.action === "delete") return { record: null };
      if (command.action !== "edit") throw new Error("Unknown resource action.");
      const url = previous.kind === "link" ? resourceUrl(command.url) : null;
      const updatedAt = new Date(Math.max(Date.now(), Date.parse(previous.updatedAt) + 1)).toISOString();
      return { record: { ...previous, ...fields, url, updatedAt } };
    });
  });
  publish(workspaceId);
  return result;
}
