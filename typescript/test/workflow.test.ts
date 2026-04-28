import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { loadWorkflow, parseWorkflowContent } from "../src/workflow.js";

test("parseWorkflowContent splits YAML front matter and prompt body", () => {
  const workflow = parseWorkflowContent(`---
tracker:
  kind: linear
  active_states:
    - Todo
    - In Progress
polling:
  interval_ms: 1500
---
Run {{ issue.identifier }}.`);

  assert.deepEqual(workflow.config, {
    tracker: {
      kind: "linear",
      active_states: ["Todo", "In Progress"],
    },
    polling: {
      interval_ms: 1500,
    },
  });
  assert.equal(workflow.promptTemplate, "Run {{ issue.identifier }}.");
});

test("parseWorkflowContent treats files without front matter as prompt-only workflows", () => {
  const workflow = parseWorkflowContent("Handle the issue.\n");

  assert.deepEqual(workflow.config, {});
  assert.equal(workflow.promptTemplate, "Handle the issue.");
});

test("loadWorkflow resolves the absolute workflow path", async () => {
  const dir = await mkdtemp(join(tmpdir(), "symphony-workflow-"));
  const workflowPath = join(dir, "WORKFLOW.md");

  await writeFile(workflowPath, "Prompt body", "utf8");

  const workflow = await loadWorkflow(workflowPath);

  assert.equal(workflow.path, workflowPath);
  assert.equal(workflow.promptTemplate, "Prompt body");
});
