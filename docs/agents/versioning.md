# Versioning

Which documents of this repo carry a version, where the app's version lives, and when
either goes up. `wrap-up` checks every change against this file; `to-spec` and
`domain-modeling` read it when they change a document listed here.

## Main documents

One path per line. Edit the list directly when a document appears or goes away.

- `SPEC.md`
- `CONTEXT.md`

Not versioned: ADRs (a new decision is a new file), feature specs and tickets under
`_scratch/` (disposable), `CLAUDE.md` / `AGENTS.md`.

## The document's version

A line right under the document's first heading:

```
**Version:** 1.3.0 (2026-10-23)
```

And a `## History` section at the bottom, newest first, one line per version:

```
- 1.3.0 (2026-10-23): added the export requirement to Done means
```

The number is `major.minor.patch`, starting at `0.1.0`:

- **major**: what the project is changed: in `SPEC.md` the "What we're building", "Not doing" or "Done means" sections; in any other document, a rule or term that changes meaning for what is already built
- **minor**: something added: a requirement, a section, a term, a rule
- **patch**: wording that keeps the meaning
- typos and formatting alone: no bump

The date comes from `date +%F`, never from memory.

## The app's version

Lives in: `not yet` (fill in `package.json "version"` once the stack is scaffolded)

One place only. Semver `major.minor.patch`, by the commits since the last version:

- breaking change (`!` after the type, or `BREAKING CHANGE:` in the body): major
- `feat`: minor
- `fix`: patch
- `chore`, `refactor`, docs only: no bump

`CHANGELOG.md` at the root, newest first, one section per version:

```
## 1.4.0 (2026-10-23)

- feat: export to CSV
- fix: empty list no longer crashes the page
```

## Who bumps

The agent proposes, the user approves. A bump is shown next to the commit message, with
the new number, the reason and the history or changelog line, and is written only on a yes.
