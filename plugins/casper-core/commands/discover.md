---
schema_version: "0.1"
type: casper:command
requires:
  - type: core:overview
    count: 1
produces:
  type: core:epic
name: discover
description: Articulate a new feature into a typed `core:epic` artifact in the casper-core workspace as the second link in the chain. Requires a `core:overview` in the workspace (typically produced by `/init-project`); downstream `/refine-story` consumes the produced `core:epic` to scope a `core:story`.
user-invocable: true
---

# /discover

Write a typed `core:epic` to the workspace, articulating a new feature so the next command in the chain has an epic to consume.

## What to do

1. Determine the workspace path. The convention is `./caspian-workspace/` relative to the repository root. If the repository has no `caspian-workspace/` directory, create it.

2. Read `./caspian-workspace/overview.md`. The project orientation it carries (purpose, audience, goals) is the context the feature lives within. If the file is missing, stop without writing the epic and tell the user: `/discover` needs a `core:overview` in the workspace, typically produced by running `/init-project` first.

3. Write `./caspian-workspace/epic.md` with the following structure:

   ```yaml
   ---
   type: core:epic
   ---
   ```

   Followed by 2–3 short paragraphs answering:

   - What feature are we delivering?
   - What user outcome does it produce?
   - Which stories make it up?
   - What does it depend on, if anything?

4. If `./caspian-workspace/epic.md` already exists, update it in place rather than overwriting blindly. Preserve the existing prose if the user has not asked for a rewrite.

5. Confirm to the user: the path of the file you wrote (or updated) and a one-sentence summary of its content.

## Scope guidance

The epic is feature-level orientation, not a full specification. Keep it scannable in a few minutes — two or three short paragraphs is the target. Do **not**:

- Restate the project overview. The epic is *one feature within* the project, not a re-frame of the whole project. The project's purpose, audience, and goals already live in `caspian-workspace/overview.md`.
- Write per-story acceptance criteria here. Those belong to the `core:story` artifact produced by `/refine-story`.
- Promote a single-story epic. If the feature is one story's worth of work, write a free-standing story without an epic wrapper.
- Let the epic span dozens of stories. If the feature has grown that large, split into two epics with explicit sequencing.
- Edit the epic mid-sprint to add stories without sprint-replanning. Capture new work as a separate epic-amendment proposal.
- Exceed two or three pages. Epics that grow past that have drifted into a full feature spec and obscure the story-level commitment.

The produced `core:epic` is a document. Documents carry `type` only — no `requires`, no `produces` in their frontmatter.

## Why this matters

`/discover` is the second step of the casper-core chain: it takes the project orientation `/init-project` produced and articulates one concrete feature into a typed parent for the user-stories that will fulfil it. The epic produced here is the artifact `/refine-story` consumes when scoping the next user story — that handoff is the proof that the typed contract composes one link at a time.
