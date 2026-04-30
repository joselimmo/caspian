# @caspian-dev/core changelog

## 0.1.0

### Minor Changes

- 3ca2b58: First public npm release of the Caspian validator stack — `@caspian-dev/core@0.1.0` and `@caspian-dev/cli@0.1.0` published with provenance attestations via GitHub Actions OIDC + Sigstore.

  This bumps both packages from the placeholder `0.0.1` to `0.1.0` per `architecture.md:296` (E1 — _"v1.0 ships CLI `0.1.0` + spec `schema_version: \"0.1\"`"_). The `0.1.0` version couples to the v0.1 spec the validator implements; future minor / patch CLI releases continue to support the same `schema_version` until a v0.2 spec is ratified.

  **Cumulative surface (Stories 2.1 → 2.8):**

  - **`@caspian-dev/core`** — pure validation library. 6-stage pipeline (byte-level encoding/BOM checks, frontmatter extraction with 4 KB cap, strict YAML 1.2 parse + post-parse boolean-coercion scan, ajv envelope validation against bundled JSON Schema Draft 2020-12, namespace warnings, allow-list scan with Levenshtein suggestions). 18 diagnostic codes (E001–E014 errors + W001–W004 warnings), each with stable doc URL `https://caspian.dev/diagnostics#caspian-<code>`. Public API: `validateFile(path: string): Promise<Diagnostic[]>` plus `DIAGNOSTIC_DEFINITIONS` constant. Runtime deps: `ajv ^8.17.0`, `yaml ^2.6.0`. No vendor coupling.

  - **`@caspian-dev/cli`** — CLI wrapper around `@caspian-dev/core` (binary in PATH = `caspian` per `bin` field). `caspian validate <path>` accepts file / directory / glob inputs. Walker uses `fast-glob` with `followSymbolicLinks: false` and a realpath safety check. Exit-code matrix: `0` clean, `1` errors present, `2` usage error, `3` internal validator error. Two output formats: `--format=human` (default; ANSI colors auto-detected via `chalk`, hint extraction, doc-URL footer) and `--format=json` with stable B4 schema (`schemaVersion: "1"`, `results[]`, `summary{files,errors,warnings}`; insertion-order keys; `field?` / `doc?` keys conditionally omitted). Runtime deps: `@caspian-dev/core` (workspace), `chalk ^5.3.0`, `commander ^12.1.0`, `fast-glob ^3.3.3`. No vendor coupling.

  - **Quality gates** — `verify-pack` published-files snapshot guard (40 files baseline); 18-case `conformance/` parity suite consumed by the CLI as a CI dog-food gate; 3-layer vendor-neutrality enforcement (`dependency-cruiser` source-level forbidden rule + `pnpm ls` lockfile audit transitive + docker-runtime release gate against `node:22-alpine`); pre-commit hook regenerating typed diagnostic-codes constants with sha256 verification.

  - **Distribution** — npm provenance via `publishConfig.provenance: true` on both packages; OIDC token from GitHub Actions; no long-lived `NPM_TOKEN`. New `examples/ci-integration/` ships a 3-line `npx @caspian-dev/cli` snippet for plugin authors' GitHub Actions PR gates (FR36).

  **License**: Apache-2.0 for both packages. Each package re-declares the license explicitly so isolated consumers see the boundary unambiguously.

  **Engines**: Node.js `>=22.13` (the v1.0 floor, locked via `.nvmrc` and `engines.node` on both packages).

This file tracks `@caspian-dev/core` semver. Decoupled from spec-level
semver (see `caspian/spec/CHANGELOG.md`) and from the CLI semver
(see `caspian/packages/cli/CHANGELOG.md`).

## Unreleased

- Initial package skeleton: ESM `@caspian-dev/core` with the canonical
  schema-loading entry point (`loader.ts`), 3-verrou single-source-of-truth
  enforcement, ajv 2020-12 envelope schema registration, and stub
  `validateFile(path)` public API. Pipeline stages 1–6 implement the full
  validation path.
- Diagnostic registry → typed TS constants (`codes.generated.ts`, 18 entries
  derived from `caspian/diagnostics/registry.json`) with sha256 header (`// Hash:
<hex>`) and `verify-codes-hash` CI gate. Adds `ajv-validate-registry` CI gate
  (registry-shape validation against `schemas/v1/diagnostic-registry.schema.json`).
  Adds `Reporter` interface and `DiagnosticDefinition` type to `./diagnostics`
  sub-export. Pre-commit hook (`simple-git-hooks` config block) regenerates
  `codes.generated.ts` on every commit.
- Pipeline stages 1–3 (`validateFile` real implementation): byte-level (`CASPIAN-E001`,
  `CASPIAN-E002`), frontmatter extraction (`CASPIAN-E004`, `CASPIAN-E005`),
  YAML parse (`CASPIAN-E003`, `CASPIAN-E006`, `CASPIAN-E007`) via `yaml` v2.x
  strict 1.2 safe-load + post-parse tab-indent and YAML 1.1 unquoted-boolean
  scans. Adds `parsers/{byte-reader,frontmatter,yaml}.ts`, `pipeline.ts`,
  `constants.ts` (4 KB cap, YAML 1.1 boolean keyword set). Adds runtime
  dependency `yaml ^2.6.0`.
- Pipeline stages 4–6 (continue-and-collect): envelope schema validation
  (`CASPIAN-E008`–`CASPIAN-E014`, ajv 2020-12) via `validators/envelope.ts`;
  namespace checks (`CASPIAN-W002`, `CASPIAN-W003`, `CASPIAN-W004`) via
  `validators/namespace.ts`; allow-list scan (`CASPIAN-W001`, 22 known fields +
  `x-*` prefix, inline Levenshtein suggestion) via `validators/allow-list.ts`.
  Extends `constants.ts` with `RECOGNIZED_FIELDS`, `SUPPORTED_SCHEMA_VERSIONS`,
  `CANONICAL_CORE_NAMES`. Fixture runner expanded from 7 (E001–E007) to 19
  (E001–E014 + W001–W004) pairs.
- Additive export `DIAGNOSTIC_DEFINITIONS: readonly DiagnosticDefinition[]` from
  `@caspian-dev/core/diagnostics`. Canonical iteration source for downstream
  consumers (replaces export-shape duck-typing in the CLI's doc-URL lookup).
  The registry sha256 header in `codes.generated.ts` is unchanged because the
  hash is computed over `caspian/diagnostics/registry.json` bytes, not over
  the generator output.
- Vendor-neutrality of `@caspian-dev/core` is mechanically enforced by
  `dependency-cruiser` (source-level lint at `packages/cli/.dependency-cruiser.cjs`)
  - lockfile audit (`scripts/audit-lockfile-vendor-neutrality.mjs` rejecting any
    resolved transitive matching `claude` or `anthropic`) + docker runtime
    release-gate (`scripts/vendor-neutrality-docker.mjs`, wired into `release.yml`
    for the v0.1.0 publish). No source change; the boundary is enforced by
    external tooling.
- First public npm release as `@caspian-dev/core@0.1.0` with provenance
  attestation. Published alongside `@caspian-dev/cli@0.1.0` from the same
  `release.yml` run via GitHub Actions OIDC + Sigstore. `dist/.tsbuildinfo`
  excluded from the published tarball (`tsBuildInfoFile` relocated outside
  `dist/`). `package.json` gains `repository`/`homepage`/`bugs`/`keywords`
  metadata fields. No source change; this release is process / infra.
