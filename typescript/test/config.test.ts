import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { resolveServiceConfig, validateDispatchConfig } from "../src/config.js";

test("resolveServiceConfig applies spec defaults and environment indirection", () => {
  const config = resolveServiceConfig(
    {
      tracker: {
        kind: "linear",
        api_key: "$LINEAR_API_KEY",
        project_slug: "DEV",
      },
      workspace: {
        root: "$SYMPHONY_WORKSPACE_ROOT",
      },
      agent: {
        max_concurrent_agents_by_state: {
          Todo: 2,
          Broken: 0,
        },
      },
    },
    "/repo/WORKFLOW.md",
    {
      LINEAR_API_KEY: "secret",
      SYMPHONY_WORKSPACE_ROOT: "workspaces",
    },
  );

  assert.equal(config.tracker.endpoint, "https://api.linear.app/graphql");
  assert.equal(config.tracker.apiKey, "secret");
  assert.deepEqual(config.tracker.activeStates, ["Todo", "In Progress"]);
  assert.equal(config.polling.intervalMs, 30_000);
  assert.equal(config.workspace.root, join("/repo", "workspaces"));
  assert.deepEqual(config.agent.maxConcurrentAgentsByState, { todo: 2 });
  assert.equal(config.codex.command, "codex app-server");
});

test("validateDispatchConfig reports missing dispatch requirements", () => {
  const config = resolveServiceConfig({}, "/repo/WORKFLOW.md", {});

  assert.deepEqual(validateDispatchConfig(config), [
    "tracker.kind is required",
    "tracker.api_key is required for dispatch",
    "tracker.project_slug is required for Linear dispatch",
  ]);
});
