# Issue tracker: Local Markdown

Specs and tickets for this repo live as markdown files in `_scratch/`.

`SPEC.md` at the root is the project-level spec and is not part of this tracker.

## Conventions

- One feature per directory: `_scratch/<feature-slug>/`
- The feature spec is `_scratch/<feature-slug>/spec.md`
- Tickets are one file per ticket at `_scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- Triage state is a `Status:` line near the top of each ticket file (see `triage-labels.md` for the role strings)
- Two `Status:` values track the work rather than triage: `in-progress` - `implement` took the ticket and has not committed it; `closed` - the ticket's work is committed. Every other value is a triage role
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## When a skill says "publish to the issue tracker"

Create a new file under `_scratch/<feature-slug>/`, creating the directory if needed.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the ticket number directly.

## Wayfinding operations

Used by `wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `_scratch/<effort>/map.md`, holding the Destination / Notes / Decisions-so-far / Not-yet-specified / Out-of-scope body.
- **Child ticket**: `_scratch/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body. A `Type:` line records the ticket type (`research` / `prototype` / `interview` / `task`); a `Status:` line records `open` / `claimed` / `resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `_scratch/<effort>/issues/` for files that are open, unblocked and unclaimed; first by number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then append a context pointer (gist plus link) to the map's Decisions-so-far.
