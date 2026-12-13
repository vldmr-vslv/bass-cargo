# bass-cargo

## Agent skills

### Issue tracker

Local markdown: specs and tickets live under `_scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.

### Versioning

Main documents: `SPEC.md`, `CONTEXT.md`. App version: `not yet`. See `docs/agents/versioning.md`.

## Project rules

`SPEC.md` at the root is the source of truth for what this project is and isn't.

### Context & local references

- Исходный сайт для переноса: `https://bass-cargo.com` (WordPress + Elementor + 10Web Builder).
- Локальные материалы аудита, снимки экрана и досье лида из Bedrock хранятся в `_refs/` (вне git — не коммитить).
- Бренд-палитра и шрифт исходного сайта: `primary: #283566`, `deep: #161e3b`, `accent: #3b5099`, шрифт `Lexend`.

### Commands

- Dev server: `npm run dev`
- Build static site (`dist/`): `npm run build`
- Astro diagnostics: `npm run check`
- TypeScript check: `npm run typecheck`
- Tests: `npm test` (`node --test tests/*.test.mjs`)

### Commits

- English, conventional commits: `feat` / `fix` / `chore` / `refactor`
- Never commit, push or merge without being asked. Propose the command and wait
- The one exception: a commit that completes an operation already in progress, such as finishing a merge or rebase

### Branches

- `dev` is the working branch
- Never commit to `main` directly; merge from `dev` on request only
