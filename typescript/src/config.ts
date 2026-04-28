import { dirname, resolve } from "node:path";
import { homedir } from "node:os";
import type { JsonObject, ServiceConfig } from "./domain.js";

type Env = Record<string, string | undefined>;

const DEFAULT_ACTIVE_STATES = ["Todo", "In Progress"];
const DEFAULT_TERMINAL_STATES = ["Closed", "Cancelled", "Canceled", "Duplicate", "Done"];

export function resolveServiceConfig(
  rawConfig: JsonObject,
  workflowPath: string,
  env: Env = process.env,
): ServiceConfig {
  const workflowDir = dirname(resolve(workflowPath));
  const tracker = objectValue(rawConfig.tracker);
  const polling = objectValue(rawConfig.polling);
  const workspace = objectValue(rawConfig.workspace);
  const hooks = objectValue(rawConfig.hooks);
  const agent = objectValue(rawConfig.agent);
  const codex = objectValue(rawConfig.codex);

  return {
    tracker: {
      kind: stringValue(tracker.kind),
      endpoint:
        stringValue(tracker.endpoint) ??
        (stringValue(tracker.kind) === "linear" ? "https://api.linear.app/graphql" : ""),
      apiKey: resolveEnvString(stringValue(tracker.api_key), env),
      projectSlug: stringValue(tracker.project_slug),
      activeStates: stringListValue(tracker.active_states, DEFAULT_ACTIVE_STATES),
      terminalStates: stringListValue(tracker.terminal_states, DEFAULT_TERMINAL_STATES),
    },
    polling: {
      intervalMs: positiveIntegerValue(polling.interval_ms, 30_000),
    },
    workspace: {
      root: resolvePathValue(stringValue(workspace.root), workflowDir, env),
    },
    hooks: {
      afterCreate: stringValue(hooks.after_create),
      beforeRun: stringValue(hooks.before_run),
      afterRun: stringValue(hooks.after_run),
      beforeRemove: stringValue(hooks.before_remove),
      timeoutMs: positiveIntegerValue(hooks.timeout_ms, 60_000),
    },
    agent: {
      maxConcurrentAgents: positiveIntegerValue(agent.max_concurrent_agents, 10),
      maxTurns: positiveIntegerValue(agent.max_turns, 20),
      maxRetryBackoffMs: positiveIntegerValue(agent.max_retry_backoff_ms, 300_000),
      maxConcurrentAgentsByState: positiveIntegerMapValue(agent.max_concurrent_agents_by_state),
    },
    codex: {
      command: stringValue(codex.command) ?? "codex app-server",
      approvalPolicy: stringValue(codex.approval_policy),
      threadSandbox: codex.thread_sandbox,
      turnSandboxPolicy: codex.turn_sandbox_policy,
      turnTimeoutMs: positiveIntegerValue(codex.turn_timeout_ms, 3_600_000),
      readTimeoutMs: positiveIntegerValue(codex.read_timeout_ms, 5_000),
      stallTimeoutMs: nonNegativeIntegerValue(codex.stall_timeout_ms, 300_000),
    },
  };
}

export function validateDispatchConfig(config: ServiceConfig): string[] {
  const errors: string[] = [];

  if (!config.tracker.kind) {
    errors.push("tracker.kind is required");
  } else if (config.tracker.kind !== "linear") {
    errors.push(`unsupported tracker.kind: ${config.tracker.kind}`);
  }

  if (!config.tracker.apiKey) {
    errors.push("tracker.api_key is required for dispatch");
  }

  if (!config.tracker.projectSlug) {
    errors.push("tracker.project_slug is required for Linear dispatch");
  }

  if (!config.codex.command) {
    errors.push("codex.command is required");
  }

  return errors;
}

function objectValue(value: unknown): JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}

function stringListValue(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) {
    return [...fallback];
  }

  const strings = value.filter((item): item is string => typeof item === "string");
  return strings.length > 0 ? strings : [...fallback];
}

function positiveIntegerValue(value: unknown, fallback: number): number {
  return Number.isInteger(value) && Number(value) > 0 ? Number(value) : fallback;
}

function nonNegativeIntegerValue(value: unknown, fallback: number): number {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : fallback;
}

function positiveIntegerMapValue(value: unknown): Record<string, number> {
  const raw = objectValue(value);
  const result: Record<string, number> = {};

  for (const [key, mapValue] of Object.entries(raw)) {
    if (Number.isInteger(mapValue) && Number(mapValue) > 0) {
      result[key.toLowerCase()] = Number(mapValue);
    }
  }

  return result;
}

function resolveEnvString(value: string | undefined, env: Env): string | undefined {
  if (!value?.startsWith("$")) {
    return value;
  }

  const envName = value.slice(1);
  const envValue = env[envName];

  return envValue && envValue.length > 0 ? envValue : undefined;
}

function resolvePathValue(value: string | undefined, workflowDir: string, env: Env): string {
  const rawPath = value ?? `${tmpDir()}/symphony_workspaces`;
  const envExpanded = rawPath.startsWith("$") ? resolveEnvString(rawPath, env) ?? rawPath : rawPath;
  const expanded = envExpanded.startsWith("~/")
    ? `${homedir()}${envExpanded.slice(1)}`
    : envExpanded;

  return resolve(workflowDir, expanded);
}

function tmpDir(): string {
  return process.env.TMPDIR ?? "/tmp";
}
