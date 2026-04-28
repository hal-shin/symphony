import test from "node:test";
import assert from "node:assert/strict";
import { resolveWorkspaceLocation, sanitizeWorkspaceKey } from "../src/workspace.js";

test("sanitizeWorkspaceKey preserves safe characters and replaces unsafe ones", () => {
  assert.equal(sanitizeWorkspaceKey("DEV-45 / launch!"), "DEV-45___launch_");
  assert.equal(sanitizeWorkspaceKey("Team.Project_123"), "Team.Project_123");
});

test("resolveWorkspaceLocation returns a path under the configured root", () => {
  const location = resolveWorkspaceLocation("/tmp/symphony_workspaces", "DEV/45");

  assert.equal(location.key, "DEV_45");
  assert.equal(location.path, "/tmp/symphony_workspaces/DEV_45");
});
