# Test catalog

Generated from `describe` / `it` / `test` blocks across all `*.test.ts`
files in `packages/{core,cli}/tests/`. Re-run `pnpm gen:test-catalog`
after changing tests; CI's `pnpm verify-test-catalog` rejects drift.

Heuristic parser — assumes vitest convention (one block per line,
2-space indent for nesting, single-line literal title strings). Dynamic
or multi-line titles are captured by their first literal segment only.

**Total**: 15 test files, 114 tests.

---
## `packages/cli/tests/integration/cli-end-to-end.test.ts` (10 tests)

- **cli end-to-end — info flags**
  - --version prints semver and exits 0
  - --help prints usage with the validate subcommand and exits 0
- **cli end-to-end — validate happy paths**
  - valid file → exit 0 with '0 errors, 0 warnings' summary
  - directory walk → exit 0
  - warning-only file → exit 0 with hint line
- **cli end-to-end — validate failure paths**
  - error file → exit 1
- **cli end-to-end — usage errors (exit 2)**
  - unknown option → exit 2 with stderr 'unknown option' + help hint
  - missing input → exit 2 with stderr 'input not found'
  - empty directory → exit 2 with 'directory contains no .md files'
- **cli end-to-end — internal error (exit 3)**
  - CASPIAN_CLI_FORCE_THROW=1 → exit 3 with stderr 'internal validator error' + 'Please report at'

## `packages/cli/tests/integration/format-json.test.ts` (10 tests)

- **format-json — schema shape (B4)**
  - valid file → schemaVersion '1' + 1 result valid:true + summary 1/0/0
  - E008 file → exit 1 + valid:false + summary.errors=1 + field='type'
  - E001 (BOM) file → no `field` key (file-level diagnostic)
  - W001 file → exit 0 + valid:true + summary.warnings=1 + verbatim message
- **format-json — multi-file aggregation**
  - directory walk → multiple results in walker order + summary aggregated
  - invalid directory → mixed results, summary aggregates errors + warnings
- **format-json — determinism (NFR19, NFR20)**
  - two consecutive runs produce byte-identical stdout
  - two consecutive runs on invalid fixtures produce byte-identical stdout
- **format-json — strict-warnings predicate (PRD Journey 6)**
  - W001 file → predicate `errors==0 && warnings==0` evaluates to false
- **format-json — invalid --format value (exit 2)**
  - --format=xml → exit 2 + stderr usage error + empty stdout

## `packages/cli/tests/unit/output/human.test.ts` (13 tests)

- **formatHuman — empty result**
  - renders '(no diagnostics)' + summary for a clean file
- **formatHuman — single error**
  - renders the diagnostic block + 'error' summary
- **formatHuman — single warning**
  - renders the diagnostic block + 'warning' summary
- **formatHuman — multi-file ordering and totals**
  - preserves file order, separates blocks with blank line, totals are correct
- **formatHuman — W001 hint extraction**
  - strips ' Did you mean…? See: …' from message and renders hint line
- **formatHuman — color toggling**
  - plain output contains no ANSI escapes when useColor is false
  - colored output contains ANSI escapes when useColor is true
- **formatHuman — skipped-count annotation (P10)**
  - appends '(N skipped)' to footer when skippedCount > 0
  - omits skipped annotation when skippedCount is 0
- **formatHuman — pluralization edge cases**
  - 0 files / 0 errors / 0 warnings
  - 2 files: 2 errors, 1 warning
- **getDocUrl — typed-constant lookup**
  - returns the canonical doc URL for known codes
  - returns undefined for unknown codes (empty string, no prefix, unregistered)

## `packages/cli/tests/unit/output/json.test.ts` (2 tests)

- **formatJson — edge cases**
  - empty results array → valid JSON with summary zeros and trailing newline
  - single file with both error and warning → valid:false + counters split correctly

## `packages/cli/tests/unit/walker.test.ts` (7 tests)

- **walker — single file mode**
  - resolves a single existing fixture file
  - throws InputNotFoundError on missing file
- **walker — directory mode**
  - walks fixtures/valid/ and finds at least 6 markdown files
  - throws EmptyDirectoryError when directory contains no .md files
- **walker — glob mode**
  - expands a glob pattern via fast-glob (not the shell)
  - throws GlobNoMatchError when pattern matches nothing
- **walker — symlink + realpath safety**
  - flags files that resolve outside cwd via skippedOutsideCwd (cross-platform)

## `packages/core/tests/fixtures-runner.test.ts` (1 test)

- **fixtures-runner — stages 1–6 (E001–E014, W001–W004)**
  - discovered the expected number of E001–E014 + W001–W004 fixture pairs

## `packages/core/tests/unit/diagnostics/codes-shape.test.ts` (5 tests)

- **@caspian-dev/core/diagnostics codes.generated**
  - exports one constant per registry entry
  - registry has one entry per exported constant
  - each constant matches the DiagnosticDefinition shape
  - codes.generated.ts has a well-formed sha256 header
  - constant count equals registry entry count

## `packages/core/tests/unit/parsers/byte-reader.test.ts` (4 tests)

- **byte-reader (stage 1)**
  - happy-path — clean UTF-8 file returns text and empty diagnostics
  - E001 — file prefixed with UTF-8 BOM emits CASPIAN-E001 line 1
  - E002 — invalid UTF-8 byte sequence emits CASPIAN-E002 line 1
  - E001 short-circuits E002 — BOM + invalid UTF-8 emits only E001

## `packages/core/tests/unit/parsers/frontmatter.test.ts` (8 tests)

- **frontmatter extractor (stage 2)**
  - happy-path — minimal frontmatter returns raw content + line numbers
  - E005 — no opening delimiter emits CASPIAN-E005 line 1
  - E005 — opening but no closing delimiter emits CASPIAN-E005 line 1
  - E004 boundary — exactly 4096 UTF-8 bytes between delimiters does NOT fire E004
  - E004 over-boundary — 4097 UTF-8 bytes emits CASPIAN-E004 line 1
  - CRLF compatibility — \r\n delimiters parse identically to \n
  - multi-byte UTF-8 byte cap — 1366 three-byte CJK runes (4098 bytes) emits E004
  - empty frontmatter — back-to-back delimiters returns empty raw, no diagnostics

## `packages/core/tests/unit/parsers/yaml.test.ts` (11 tests)

- **yaml parser (stage 3)**
  - happy-path — clean key-value parses without diagnostics
  - E003 — leading tab on raw line 1 emits CASPIAN-E003 with line = startLine + 1
  - E003 — tab on raw line 3 emits line = startLine + 3 (matches fixture E003 expected line 4)
  - E006 — unclosed flow sequence emits CASPIAN-E006
  - E006 — unsupported custom tag is rejected as parse error (NFR5 safe-load)
  - E007 — `enabled: yes` (unquoted YAML 1.1 boolean) emits CASPIAN-E007
  - E007 — case-insensitive (`YES`) also emits CASPIAN-E007
  - E007 — multiple unquoted booleans emit multiple diagnostics in one pass
  - no false positive — quoted `"yes"` does NOT emit E007
  - no false positive — actual `true` does NOT emit E007
  - E007 — all 6 keywords (on/off/yes/no/y/n) trigger the diagnostic

## `packages/core/tests/unit/pipeline.test.ts` (11 tests)

- **pipeline orchestrator**
  - stage 1 short-circuits — BOM fixture returns ONLY E001 (no E005)
  - stage 2 short-circuits — missing-delimiter fixture returns ONLY E005 (no E006)
  - stage 3 short-circuits — tab-indent fixture returns ONLY E003 (stages 4–6 do not run)
  - clean fixture returns empty diagnostics array (stages 1–6 pass)
  - stage 4 — E008 fixture returns ONLY E008 (type missing)
  - stage 5 — W002 fixture returns ONLY W002 (non-core namespace)
  - stage 6 — W001 fixture returns ONLY W001 (unknown field)
  - stage 6 — vendor-namespaced unknown field still emits W001 (stage 4 clean)
  - **stages 4–6 continue-and-collect (synthetic temp fixtures)**
    - W002 (non-core type) + W001 (unknown field) both fire on the same file
    - E008 (missing type) + W001 (unknown field) both fire on the same file
  - REPO_ROOT helper resolves correctly

## `packages/core/tests/unit/smoke.test.ts` (3 tests)

- **@caspian-dev/core smoke**
  - exports validateFile as a function
  - REPO_ROOT resolves to caspian/
  - FIXTURES_DIR and SCHEMAS_DIR resolve to existing directories

## `packages/core/tests/unit/validators/allow-list.test.ts` (8 tests)

- **scanAllowList — stage 6**
  - no W001 for a recognized field
  - no W001 for all 22 recognized fields
  - no W001 for x-* prefixed field
  - W001 for unknown field — reports correct line
  - W001 for unknown field — message includes suggestion for close match
  - W001 for vendor-colon-namespaced key (sealed fixture behavior)
  - W001 message has no suggestion for unrelated field name
  - no W001 when raw frontmatter is not a MAP

## `packages/core/tests/unit/validators/envelope.test.ts` (11 tests)

- **validateEnvelope — stage 4**
  - valid envelope: returns empty diagnostics
  - valid envelope with requires + produces: returns empty diagnostics
  - E008 — type missing: reports line 1
  - E008 — data is null: returns E008 at startLine
  - E009 — type not in namespace:name form: reports line 2
  - E010 — requires not array: reports line 3
  - E011 — requires entry missing type: reports line 4
  - E012 — requires entry invalid shape (extra property): reports line 5
  - E013 — produces not object: reports line 3
  - E014 — produces missing type: reports line 3
  - E008 not duplicated by E009 when type is empty

## `packages/core/tests/unit/validators/namespace.test.ts` (10 tests)

- **checkNamespace — stage 5**
  - no warnings for valid core type
  - no warnings when schema_version is absent
  - no warnings when schema_version is recognized
  - W002 — non-core namespace: reports line 2
  - W003 — unrecognized schema_version: reports line 2
  - W004 — unrecognized core name: reports line 2
  - no W002 for bare type (no colon) — E009 covers that
  - W004 for multi-colon core type (core:story:v2)
  - no warnings when data is null
  - all recognized core names produce no W004
