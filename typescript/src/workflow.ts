import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { JsonObject, WorkflowDefinition } from "./domain.js";

const FRONT_MATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export async function loadWorkflow(
  workflowPath = resolve(process.cwd(), "WORKFLOW.md"),
): Promise<WorkflowDefinition> {
  const absolutePath = resolve(workflowPath);
  const content = await readFile(absolutePath, "utf8");

  return {
    path: absolutePath,
    ...parseWorkflowContent(content),
  };
}

export function parseWorkflowContent(
  content: string,
): Pick<WorkflowDefinition, "config" | "promptTemplate"> {
  const match = FRONT_MATTER_PATTERN.exec(content);

  if (!match) {
    return {
      config: {},
      promptTemplate: content.trim(),
    };
  }

  const rawConfig = parseYamlSubset(match[1] ?? "");

  if (!isPlainObject(rawConfig)) {
    throw new Error("Workflow front matter must decode to an object");
  }

  return {
    config: rawConfig,
    promptTemplate: (match[2] ?? "").trim(),
  };
}

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

interface YamlLine {
  indent: number;
  text: string;
}

interface ParseResult {
  value: unknown;
  index: number;
}

function parseYamlSubset(source: string): JsonObject {
  const lines = source
    .split(/\r?\n/)
    .map((line) => ({
      indent: line.match(/^ */)?.[0].length ?? 0,
      text: line.trim(),
    }))
    .filter((line) => line.text.length > 0 && !line.text.startsWith("#"));

  if (lines.length === 0) {
    return {};
  }

  const result = parseMap(lines, 0, lines[0]?.indent ?? 0);

  if (result.index !== lines.length || !isPlainObject(result.value)) {
    throw new Error("Unsupported workflow front matter shape");
  }

  return result.value;
}

function parseMap(lines: YamlLine[], start: number, indent: number): ParseResult {
  const value: JsonObject = {};
  let index = start;

  while (index < lines.length) {
    const line = lines[index];

    if (!line || line.indent < indent || line.text.startsWith("- ")) {
      break;
    }

    if (line.indent > indent) {
      throw new Error(`Unexpected YAML indentation near: ${line.text}`);
    }

    const separator = line.text.indexOf(":");

    if (separator < 1) {
      throw new Error(`Unsupported YAML line: ${line.text}`);
    }

    const key = line.text.slice(0, separator).trim();
    const rawValue = line.text.slice(separator + 1).trim();
    const nextLine = lines[index + 1];

    if (rawValue.length > 0) {
      value[key] = parseScalar(rawValue);
      index += 1;
      continue;
    }

    if (!nextLine || nextLine.indent <= line.indent) {
      value[key] = {};
      index += 1;
      continue;
    }

    const nested = nextLine.text.startsWith("- ")
      ? parseSequence(lines, index + 1, nextLine.indent)
      : parseMap(lines, index + 1, nextLine.indent);

    value[key] = nested.value;
    index = nested.index;
  }

  return { value, index };
}

function parseSequence(lines: YamlLine[], start: number, indent: number): ParseResult {
  const value: unknown[] = [];
  let index = start;

  while (index < lines.length) {
    const line = lines[index];

    if (!line || line.indent < indent) {
      break;
    }

    if (line.indent > indent || !line.text.startsWith("- ")) {
      throw new Error(`Unsupported YAML sequence line: ${line.text}`);
    }

    value.push(parseScalar(line.text.slice(2).trim()));
    index += 1;
  }

  return { value, index };
}

function parseScalar(value: string): unknown {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  if (value === "null") {
    return null;
  }

  const numericValue = Number(value);

  return Number.isFinite(numericValue) && value.trim() !== "" ? numericValue : value;
}
