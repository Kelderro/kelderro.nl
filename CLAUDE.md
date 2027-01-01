# kelderro.nl

Portfolio and business website: a static Astro site on Cloudflare Pages. The [README](README.md) describes the architecture and deployment, and [`docs/adr/`](docs/adr/README.md) the decisions behind it. Read the relevant ADR before changing something it covers.

## Commands

- `pnpm run check`: lint, format check, type check and all Playwright tests, headless. Run it before you call a change finished.
- `pnpm run test:headless tests/home.spec.ts --project=chromium`: one test file in one browser, while working.
- `pnpm run lint:fix` and `pnpm run format`: fix lint and formatting.
- `pnpm run build`: production build.

Don't use `pnpm test`: it opens visible browsers.

## Rules

- Never push to `main`, merge a pull request or start a deploy, rollback or infrastructure workflow. A merge to `main` deploys production.
- Work on a branch named after the type of change, such as `fix/…`, `feat/…`, `chore/…` or `ci/…`, with commit messages in the same style: `fix: …`.
- Link an issue for a feature, a bug, or anything that needs an ADR. Put `Closes #NNN` in the pull request. If there is no issue, propose one and wait for approval before creating it. Small chores, documentation fixes and dependency updates don't need one.
- Don't weaken a check, test, budget or security header to make a change pass. Say what fails instead.
- Don't change `.devcontainer/`, `.github/` or `infra/` unless the task is about them.
- The privacy page promises no cookies and no third-party requests. Don't add either (ADR 0002).
- Record a significant technical decision as a new ADR. Don't rewrite an accepted one.

## Dev container

Outgoing traffic is limited to a list of hosts and there is no general `sudo` (ADR 0013). If a host is blocked, report it. Don't work around it.
