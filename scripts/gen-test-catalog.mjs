#!/usr/bin/env node
/**
 * scripts/gen-test-catalog.mjs — generates TESTS.md at repo root.
 *
 * Walks packages/{core,cli}/tests/ recursively for *.test.ts files,
 * extracts the describe / it / test hierarchy via line-by-line regex
 * with indentation-derived depth (vitest convention: 2-space indent =
 * one nesting level), and emits a Markdown catalog grouped by file.
 *
 * Modes:
 *   gen-test-catalog.mjs            → write TESTS.md at repo root
 *   gen-test-catalog.mjs --check    → exit 1 if regenerated content
 *                                     differs from the on-disk TESTS.md
 *
 * Pure-Node ESM, no external deps. Heuristic-based parsing — assumes
 * tests follow the standard vitest style (one describe/it per line,
 * 2-space indent, single-line title strings). Multi-line titles or
 * dynamic test names are reported by the first-line literal only.
 *
 * Epic 2 retrospective AI-S1 / Story 2.10 candidate.
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "..");
const OUTPUT_PATH = path.join(REPO_ROOT, "TESTS.md");
const TEST_ROOTS = [
  path.join(REPO_ROOT, "packages", "core", "tests"),
  path.join(REPO_ROOT, "packages", "cli", "tests"),
];

const EXIT_OK = 0;
const EXIT_DRIFT = 1;

// Match a leading-indent describe/it/test call with a literal-string
// title. The string body permits escaped characters (\\.) but not the
// closing quote. Backreference \3 binds the opening quote (', ", or `).
const TEST_RX =
  /^(\s*)(describe|it|test)\s*\(\s*(['"`])((?:\\.|(?!\3)[^\\])*)\3/;

function walkTestFiles(dir, results = []) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTestFiles(full, results);
    } else if (entry.isFile() && full.endsWith(".test.ts")) {
      results.push(full);
    }
  }
  return results;
}

function extractEntries(filePath) {
  const src = readFileSync(filePath, "utf8");
  const lines = src.split(/\r?\n/);
  const entries = [];
  for (const line of lines) {
    const m = TEST_RX.exec(line);
    if (!m) continue;
    const [, indent, kind, , rawName] = m;
    // Unescape common escape sequences for readable output.
    const name = rawName.replace(/\\(["'`\\])/g, "$1");
    const depth = Math.floor(indent.length / 2);
    entries.push({ kind, name, depth });
  }
  return entries;
}

function relativeFromRoot(filePath) {
  return path.relative(REPO_ROOT, filePath).split(path.sep).join("/");
}

function countTests(entries) {
  return entries.filter((e) => e.kind !== "describe").length;
}

function renderFileSection(filePath, entries) {
  const rel = relativeFromRoot(filePath);
  const testCount = countTests(entries);
  if (entries.length === 0) {
    return [`## \`${rel}\`\n\n_(no describe/it/test entries detected)_\n`];
  }
  const noun = testCount === 1 ? "test" : "tests";
  const lines = [`## \`${rel}\` (${testCount} ${noun})`, ""];
  for (const entry of entries) {
    const indent = "  ".repeat(entry.depth);
    if (entry.kind === "describe") {
      lines.push(`${indent}- **${entry.name}**`);
    } else {
      lines.push(`${indent}- ${entry.name}`);
    }
  }
  lines.push("");
  return lines;
}

function renderCatalog(fileEntries) {
  const totalFiles = fileEntries.length;
  const totalTests = fileEntries.reduce(
    (sum, { entries }) => sum + countTests(entries),
    0,
  );

  const header = [
    "# Test catalog",
    "",
    "Generated from `describe` / `it` / `test` blocks across all `*.test.ts`",
    "files in `packages/{core,cli}/tests/`. Re-run `pnpm gen:test-catalog`",
    "after changing tests; CI's `pnpm verify-test-catalog` rejects drift.",
    "",
    "Heuristic parser — assumes vitest convention (one block per line,",
    "2-space indent for nesting, single-line literal title strings). Dynamic",
    "or multi-line titles are captured by their first literal segment only.",
    "",
    `**Total**: ${totalFiles} test file${totalFiles === 1 ? "" : "s"}, ${totalTests} test${totalTests === 1 ? "" : "s"}.`,
    "",
    "---",
    "",
  ];

  const sections = [];
  for (const { filePath, entries } of fileEntries) {
    sections.push(...renderFileSection(filePath, entries));
  }

  return `${header.join("\n")}${sections.join("\n")}`;
}

function generate() {
  const allFiles = TEST_ROOTS.flatMap((root) => walkTestFiles(root)).sort();
  const fileEntries = allFiles.map((filePath) => ({
    filePath,
    entries: extractEntries(filePath),
  }));
  return renderCatalog(fileEntries);
}

function main() {
  const args = process.argv.slice(2);
  const checkMode = args.includes("--check");

  const generated = generate();

  if (checkMode) {
    let onDisk = "";
    try {
      onDisk = readFileSync(OUTPUT_PATH, "utf8");
    } catch {
      process.stderr.write(
        `gen-test-catalog: TESTS.md not found at ${OUTPUT_PATH} — run \`pnpm gen:test-catalog\` to create it.\n`,
      );
      process.exit(EXIT_DRIFT);
    }
    if (onDisk !== generated) {
      process.stderr.write(
        "gen-test-catalog: TESTS.md is out of sync with current tests. Run `pnpm gen:test-catalog` and commit the result.\n",
      );
      process.exit(EXIT_DRIFT);
    }
    process.stdout.write("TESTS.md is up to date.\n");
    process.exit(EXIT_OK);
  }

  writeFileSync(OUTPUT_PATH, generated, "utf8");
  process.stdout.write(`Wrote ${OUTPUT_PATH}\n`);
}

main();
