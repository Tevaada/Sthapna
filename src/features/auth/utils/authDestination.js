const defaultDestination = "/workspaces";
const allowedWorkspacePath = /^\/workspaces\/[a-z0-9_-]+\/(?:dashboard|projects|tasks|channels|resources|settings|notifications|assignments(?:\/[a-z0-9_-]+)?|review(?:\/[a-z0-9_-]+\/[a-z0-9_-]+)?)$/i;
const globalPaths = new Set([defaultDestination, "/calendar", "/notifications", "/account"]);

export function authDestination(value) {
  if (typeof value !== "string" || value.length > 4096 || !value.startsWith("/") ||
    value.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(value)) return defaultDestination;
  const path = value.split(/[?#]/, 1)[0];
  return globalPaths.has(path) || allowedWorkspacePath.test(path) ? value : defaultDestination;
}

export function authPageHref(page, destination) {
  const next = authDestination(destination);
  return next === defaultDestination ? page : `${page}?${new URLSearchParams({ next })}`;
}
