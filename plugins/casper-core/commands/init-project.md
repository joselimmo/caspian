---
schema_version: "0.1"
type: casper:command
produces:
  type: core:overview
name: init-project
description: Bootstrap a greenfield project by writing a typed `core:overview` artifact to the workspace as the first link in the casper-core chain. Operates with no preconditions; downstream `/discover`, `/refine-story`, and `/plan-story` consume the resulting orientation document.
user-invocable: true
---

# /init-project

Write a fresh `core:overview` artifact to the workspace and confirm the path back to the user.

## What to do

1. Determine the workspace path. The convention is `./caspian-workspace/` relative to the repository root. If the repository has no `caspian-workspace/` directory, create it.

2. Write `./caspian-workspace/overview.md` with the following structure:

   ```yaml
   ---
   type: core:overview
   ---
   ```

   Followed by 2–3 short paragraphs answering:

   - What is this project?
   - Who is it for?
   - What are its goals — the *why* and the *where it is going*?

3. If `./caspian-workspace/overview.md` already exists, update it in place rather than overwriting blindly. Preserve the existing prose if the user has not asked for a rewrite.

4. Confirm to the user: the path of the file you wrote (or updated) and a one-sentence summary of its content.

## Scope guidance

The overview is a project-level orientation document. Keep it scannable in a few minutes — two or three short paragraphs is the target. Do **not**:

- Enumerate features. Feature lists belong to `core:epic` artifacts produced by `/discover`.
- Record decisions with alternatives weighed. Decisions belong to `core:adr` artifacts.
- Define vocabulary. Per-term definitions belong to `core:glossary` artifacts.
- Exceed two or three pages. Overviews that grow past that have drifted into another artifact type.

The produced `core:overview` is a document. Documents carry `type` only — no `requires`, no `produces` in their frontmatter.

## Why this matters

`/init-project` is the head of the casper-core chain. Every downstream skill that needs project context reads this artifact. `/discover` consumes it when articulating an epic for a new feature; `/refine-story` and `/plan-story` lean on it for project framing; code-review skills check alignment to project goals; other agents load it as orientation when they pick up the project mid-work. A clean, scannable `core:overview` is the foundation the rest of the chain rests on.
