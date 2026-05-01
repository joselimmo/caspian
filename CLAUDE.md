# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Caspian is the spec + tooling for the **Composable Agent Skill Protocol** — a 4-field YAML frontmatter contract (`schema_version`, `type`, `requires`, `produces`) that turns any Markdown agent / skill / command / memory doc into a typed, composable unit. Two artifacts ship together: the normative spec under `spec/` (CC-BY-4.0) and a vendor-neutral validator (Apache-2.0) published as `@caspian-dev/cli` (binary `caspian`) backed by `@caspian-dev/core`.

The repo is bootstrapping toward v1.0 — most directories named in `README.md` (`plugins/casper-core/`, `site/`) do not exist yet and land per-story.

## Toolchain

- pnpm workspace (`pnpm@10.26.1`), Node ≥ 22.13 (`.nvmrc`: `22.13`).
- TypeScript with `module: nodenext`, ESM only — `.js` extensions are **required** in relative import specifiers (e.g. `import { foo } from "./bar.js"`) even when the source is `.ts`.
- Biome for lint + format. Filenames must be `kebab-case`; no default exports outside `*.config.{ts,mjs}`. No emojis in source.
- Vitest for tests. Changesets for versioning/release.

## Common commands

Run from the repo root unless noted.

```bash
pnpm install                  # also wires the pre-commit hook (see "Pre-commit" below)
pnpm lint                     # biome check . — CI gate
pnpm build                    # tsc -b across both packages, plus codegen + schema copy
pnpm test                     # vitest run, all packages
pnpm conformance              # runs conformance/runner.mjs against packages/cli/dist/cli.js
                              #   (build first; runner spawns the built CLI)
pnpm depcruise                # vendor-neutrality boundary (no @anthropic-ai / @claude imports)
pnpm audit-vendor-neutrality  # lockfile-level vendor-neutrality audit
pnpm verify-pack              # snapshot of files included in @caspian-dev/cli npm tarball
pnpm verify-codes-hash        # asserts codes.generated.ts header sha256 matches registry.json
pnpm ajv-validate-registry    # ajv-validates diagnostics/registry.json against schema
```

Per-package (use `pnpm --filter <name>` from root, or `cd` into the package):

```bash
pnpm --filter @caspian-dev/core test
pnpm --filter @caspian-dev/cli  test
pnpm --filter @caspian-dev/core test:watch
pnpm --filter @caspian-dev/core gen:codes        # regen codes.generated.ts from registry
```

Single-test invocations go through vitest's filename / -t filters:

```bash
pnpm --filter @caspian-dev/core exec vitest run tests/unit/parsers/yaml.test.ts
pnpm --filter @caspian-dev/core exec vitest run -t "rejects tabs"
```

CLI integration tests (`packages/cli/tests/integration/*.test.ts`) build the package in `beforeAll`, so they're slow (~25s) and run with `fileParallelism: false` (Windows tinypool race — see `packages/cli/vitest.config.ts`).

## Architecture

### Two-package split

- **`@caspian-dev/core`** (`packages/core/`) — pure validation library, no CLI surface, no I/O concerns beyond `fs.readFile`. Single public entry: `validateFile(path) → Promise<Diagnostic[]>`. Named exports only.
- **`@caspian-dev/cli`** (`packages/cli/`) — thin wrapper exposing the `caspian` binary. Owns argv parsing (commander), filesystem walking (`fast-glob`), output formatting (human / JSON), exit codes. Delegates all validation to `core`.

The split exists so any alternative host (LSP, install-time hook, CI ajv layer) can consume `core` without inheriting CLI deps.

### Validation pipeline (6 stages, in `packages/core/src/pipeline.ts`)

| Stage | Module | Diagnostics | Mode |
|---|---|---|---|
| 1 | `parsers/byte-reader.ts` | E001, E002 | fail-fast |
| 2 | `parsers/frontmatter.ts` | E004, E005 | fail-fast |
| 3 | `parsers/yaml.ts` | E003, E006, E007 | fail-fast |
| 4 | `validators/envelope.ts` | E008–E014 | continue-and-collect |
| 5 | `validators/namespace.ts` | W002, W003, W004 | continue-and-collect |
| 6 | `validators/allow-list.ts` | W001 | continue-and-collect |

Stages 1–3 short-circuit (failure suppresses later stages for that file). Stages 4–6 always run together. When adding a stage, preserve this ordering and the fail-fast / collect distinction — the fixtures runner (`packages/core/tests/fixtures-runner.test.ts`) and conformance suite assume it.

### Three sources of truth — kept in lockstep

1. `spec/core.md` — normative prose (CC-BY-4.0, every author-facing rule).
2. `schemas/v1/envelope.schema.json` — machine contract (Draft 2020-12).
3. `diagnostics/registry.json` — code → severity / rule / message / doc mapping.

The TypeScript file `packages/core/src/diagnostics/codes.generated.ts` is **generated** from `diagnostics/registry.json` (`pnpm gen:codes`, run via the pre-commit hook on every commit and again at build time). It carries a sha256 header that `pnpm verify-codes-hash` checks in CI — never hand-edit it. If you change the registry, regen and commit both files together.

### Schema loader is the single ingress point

`packages/core/src/schemas/loader.ts` is the **only** module allowed to read bundled JSON Schemas. Three locks enforce this:

1. `tsconfig.json` `rootDir: "./src"` — no `../../../schemas/` ascent imports.
2. Biome `noRestrictedImports` in `biome.json` — explicitly forbids the schema paths everywhere except `loader.ts` (which has an override).
3. CI grep audit — only one match for `envelope.schema` under `packages/core/src`.

If you need schema bytes elsewhere, route through `loader.ts` — don't bypass.

### Vendor-neutrality (3 layers)

Caspian is intentionally vendor-neutral — it cannot depend on `@anthropic-ai/*` or `@claude/*` packages.

1. **Source-level**: `pnpm depcruise` (config: `packages/cli/.dependency-cruiser.cjs`) blocks any import edge from `packages/{core,cli}/src` into `node_modules/@anthropic-ai|@claude`.
2. **Lockfile-level**: `pnpm audit-vendor-neutrality` (`scripts/audit-lockfile-vendor-neutrality.mjs`) scans `pnpm-lock.yaml` for transitive vendor packages.
3. **Runtime**: `pnpm vendor-neutrality:docker` runs the CLI in a clean container.

All three are CI gates. Don't disable them — find a vendor-neutral alternative.

### Conformance suite

`conformance/cases/NNN-<slug>/` directories pair an `input.md` with `expected.json` (a list of expected diagnostic codes). `conformance/runner.mjs` spawns any validator binary that accepts `validate <input.md> --format=json` and emits the B4 JSON schema (`schemaVersion: "1"`, `results[]`, `summary{}` — see `packages/cli/README.md`). Only the diagnostic `code` is the conformance contract; `line`, `severity`, `field`, `message`, `doc` are informational. Treat third-party validators as first-class — run `pnpm conformance` against any change that touches diagnostics or pipeline ordering.

`fixtures/{valid,invalid}/` is the in-package equivalent driven by `packages/core/tests/fixtures-runner.test.ts`. Invalid fixtures are excluded from biome/lint by design (`biome.json` ignore list).

## Conventions

- **Diagnostics naming**: `CASPIAN-E0xx` for errors, `CASPIAN-W0xx` for warnings. Add a new code by editing `diagnostics/registry.json` first, then `pnpm gen:codes` to regen the typed constants, then plumb it through the appropriate stage. Bump the registry's hash header — the build will fail until `verify-codes-hash` is re-aligned.
- **No emojis** in code, comments, or generated output.
- **`hooks.config.json`** + `scripts/install-pre-commit.mjs` (run by `prepare`) installs a pre-commit hook that re-runs `gen:codes` and stages `codes.generated.ts`. If you skip the hook, CI's `verify-codes-hash` will catch the drift.
- **CLI exit codes**: 0 = clean, 1 = at least one error diagnostic, 2 = usage error, 3 = internal validator error. Defined in `packages/cli/src/constants.ts` — keep these stable; downstream CI gates pin on them.
