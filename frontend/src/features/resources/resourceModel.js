import { TASK_SUBMISSION_LIMITS } from "@/features/tasks/constants/taskSubmissionConstants";
import { isValidSubmissionAttachment, isValidSubmissionLink } from "@/features/tasks/utils/taskSubmissionValidation";

export const RESOURCE_CATEGORIES = [
  ["brief", "Project brief"],
  ["guidelines", "Submission guidelines"],
  ["reference", "Reference materials"],
];

export const RESOURCE_EXTENSIONS = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "png", "jpg", "jpeg", "webp", "zip", "md"];
export const RESOURCE_LIMITS = { title: 100, bytes: TASK_SUBMISSION_LIMITS.MAX_FILE_SIZE, url: TASK_SUBMISSION_LIMITS.LINK_MAX_LENGTH };
export const resourceEvent = "sthapna-resources-change";

export const isResourceCategory = (key) => RESOURCE_CATEGORIES.some(([id]) => id === key);
export const resourceCategoryLabel = (key) => RESOURCE_CATEGORIES.find(([id]) => id === key)?.[1];
export const resourceExtension = (name) => name.slice(name.lastIndexOf(".") + 1).toLowerCase();

export function resourceHref(workspaceId, category = "all", resourceId) {
  const query = new URLSearchParams();
  if (isResourceCategory(category)) query.set("category", category);
  if (resourceId) query.set("resource", resourceId);
  const base = `/workspaces/${encodeURIComponent(workspaceId)}/resources`;
  return query.size ? `${base}?${query}` : base;
}

export function resourceFields(input) {
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!title || title.length > RESOURCE_LIMITS.title) throw new Error(`Enter a title of 1 to ${RESOURCE_LIMITS.title} characters.`);
  if (!isResourceCategory(input.category)) throw new Error("Choose a resource category.");
  return { title, category: input.category };
}

export function resourceUrl(value) {
  const url = typeof value === "string" ? value.trim() : "";
  if (!/^https?:\/\//i.test(url) || /[\s\\\u0000-\u001f\u007f]/.test(url) || !isValidSubmissionLink(url)) {
    throw new Error("Enter a valid HTTP or HTTPS link without credentials.");
  }
  const normalized = new URL(url).href;
  if (normalized.length > RESOURCE_LIMITS.url) throw new Error("The resource link is too long.");
  return normalized;
}

function validFileMetadata(id, metadata) {
  return metadata && isValidSubmissionAttachment({ ...metadata, id }) &&
    RESOURCE_EXTENSIONS.includes(resourceExtension(metadata.name)) &&
    (metadata.type === "" || /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i.test(metadata.type)) &&
    metadata.type.length <= 127;
}

export function resourceFileMetadata(file) {
  if (typeof File === "undefined" || !(file instanceof File)) throw new Error("Choose a file.");
  if (file.size === 0) throw new Error("Choose a file that is not empty.");
  if (file.size > RESOURCE_LIMITS.bytes) throw new Error("The file exceeds the 10 MiB limit.");
  const metadata = { name: file.name, type: file.type, size: file.size };
  if (!validFileMetadata("resource", metadata)) throw new Error("This filename or file format is unsupported.");
  return metadata;
}

export async function resourceDigest(blob) {
  const bytes = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, "0")).join("");
}

const validId = (value) => typeof value === "string" && /^[a-z0-9_-]{1,128}$/i.test(value);
const validTime = (value) => typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;

export function validateResource(record, workspaceId, resourceId = record?.id) {
  const invalid = () => { throw new Error("Resource metadata is invalid."); };
  if (!record || !validId(resourceId) || !validId(workspaceId) ||
    record.id !== resourceId || record.workspaceId !== workspaceId || !validId(record.authorId) ||
    !validTime(record.createdAt) || !validTime(record.updatedAt) || record.updatedAt < record.createdAt) invalid();
  if (resourceFields(record).title !== record.title) invalid();
  if (record.kind === "file") {
    if (!validFileMetadata(resourceId, record.file) || typeof record.file.digest !== "string" ||
      !/^[a-f0-9]{64}$/.test(record.file.digest) || record.url !== null) invalid();
  } else if (record.kind !== "link" || record.file !== null || resourceUrl(record.url) !== record.url) {
    invalid();
  }
  return record;
}
