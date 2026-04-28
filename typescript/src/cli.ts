#!/usr/bin/env node
import { resolveServiceConfig, validateDispatchConfig } from "./config.js";
import { loadWorkflow } from "./workflow.js";

interface CliOptions {
  checkOnly: boolean;
  workflowPath?: string;
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  const options = parseArgs(argv);

  if (options === "help") {
    printUsage();
    return 0;
  }

  const workflow = await loadWorkflow(options.workflowPath);
  const config = resolveServiceConfig(workflow.config, workflow.path);

  if (options.checkOnly) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          workflowPath: workflow.path,
          promptCharacters: workflow.promptTemplate.length,
          trackerKind: config.tracker.kind ?? null,
          activeStates: config.tracker.activeStates,
          workspaceRoot: config.workspace.root,
        },
        null,
        2,
      ),
    );
    return 0;
  }

  const errors = validateDispatchConfig(config);

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(error);
    }
    return 1;
  }

  console.log("Symphony TypeScript scaffold is ready for dispatch implementation.");
  return 0;
}

function parseArgs(argv: string[]): CliOptions | "help" {
  const options: CliOptions = { checkOnly: false };

  for (const arg of argv) {
    if (arg === "--") {
      continue;
    }

    if (arg === "--help" || arg === "-h") {
      return "help";
    }

    if (arg === "--check") {
      options.checkOnly = true;
      continue;
    }

    if (options.workflowPath) {
      throw new Error(`Unexpected argument: ${arg}`);
    }

    options.workflowPath = arg;
  }

  return options;
}

function printUsage(): void {
  console.log(`Usage: symphony-ts [--check] [path-to-WORKFLOW.md]

Options:
  --check   Load the workflow file and resolve defaults without dispatch validation.
  --help    Show this help text.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
