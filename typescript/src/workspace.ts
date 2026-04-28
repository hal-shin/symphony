import { resolve, sep } from "node:path";

export interface WorkspaceLocation {
  key: string;
  path: string;
}

export function sanitizeWorkspaceKey(identifier: string): string {
  return identifier.replace(/[^A-Za-z0-9._-]/g, "_");
}

export function resolveWorkspaceLocation(
  workspaceRoot: string,
  issueIdentifier: string,
): WorkspaceLocation {
  const root = resolve(workspaceRoot);
  const key = sanitizeWorkspaceKey(issueIdentifier);
  const path = resolve(root, key);

  if (!isPathInside(root, path)) {
    throw new Error(`Resolved workspace path escaped root: ${path}`);
  }

  return { key, path };
}

function isPathInside(root: string, target: string): boolean {
  return target === root || target.startsWith(root.endsWith(sep) ? root : `${root}${sep}`);
}
