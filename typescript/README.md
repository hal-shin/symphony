# Symphony TypeScript

This directory contains the TypeScript scaffold for a Symphony service implementation. It is a
baseline project, not a complete orchestrator.

The scaffold covers the first implementation seams from `../SPEC.md`:

- `WORKFLOW.md` loading with optional YAML front matter.
- Typed config defaults and dispatch preflight validation.
- Workspace key/path helpers for per-issue workspaces.
- A CLI entrypoint that can parse and check a workflow file.
- No npm runtime dependencies, so the baseline can validate in offline development environments.

## Requirements

- Node.js `22+`
- pnpm `10+`
- TypeScript compiler (`tsc`) available on `PATH`

## Commands

```bash
pnpm install
pnpm lint
pnpm test
pnpm build
pnpm start -- --check ../SPEC.md
```

`--check` validates that the selected workflow-like Markdown file can be loaded and that defaults can
be resolved. It does not require Linear credentials. Full dispatch validation is available through
`validateDispatchConfig` and is intentionally stricter.
