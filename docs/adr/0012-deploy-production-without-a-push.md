# 12. Deploy production without a push to main

- Status: Accepted
- Date: 2027-01-01
- Issues: [#233](https://github.com/Kelderro/kelderro.nl/issues/233), [#234](https://github.com/Kelderro/kelderro.nl/issues/234)

## Context

Production was only deployed on a push to `main`. That left two gaps:

- **Automatic merges were never deployed.** `dependabot-auto-merge.yml` merges with `GITHUB_TOKEN`, and GitHub starts no `push` workflows for that. None of the 18 updates merged this way between 6 November and 31 December 2026 started a deploy. They went live with the next merge done by a person, and nothing reported it. An urgent security fix would have waited just as long.
- **Dates went out of date.** The site is static (ADR 0005), so the footer year, the years of experience and the "Present" label in the career timeline are calculated when it is built. On 1 January 2027 the footer still said 2026.

After a rollback, `main` is ahead of production on purpose (ADR 0011). A deploy that nobody asked for could bring the rolled-back version live again.

## Decision

`ci.yml` deploys production on every run on `main`, whatever started it. Its conditions check for the `main` branch instead of a push, so each of these runs gets the same checks, smoke tests and automatic rollback. Besides a push, it is started by:

- **A schedule:** on the first of every month, when the calculated dates change, and every Monday as a safety net.
- **A person:** Actions → CI → Run workflow, on `main`. On another branch this only builds and runs the E2E tests.
- **An automatic Dependabot merge:** `deploy-dependabot-merges.yml` runs when CI passes on a Dependabot pull request, waits up to 10 minutes for the merge, and starts `ci.yml` on `main`. GitHub does allow `GITHUB_TOKEN` to start a `workflow_dispatch` run. The workflow checks out no code and can only start workflows and read pull requests.

**Rollbacks are respected.** Scheduled runs and runs started by `deploy-dependabot-merges.yml` first run `scripts/pages-production.mjs check-not-rolled-back`. It fails when the live deployment is not the newest successful production deployment. The run stops before the deploy and is reported as failed. A push or a run started by a person deploys as before.

## Consequences

**Good**

- A Dependabot update is live minutes after its automatic merge.
- Calculated dates are at most a few hours out of date after a month or year changes.
- Production can be deployed by hand, without a commit.
- No new secret, token or GitHub App is needed.

**Bad**

- After a rollback, the scheduled and Dependabot deploys fail until a fix is deployed. That is intended, but it makes noise.
- If an automatic merge takes longer than 10 minutes after CI passes, it waits for the next scheduled deploy or push.
- GitHub may start scheduled runs late, and turns schedules off in a public repository after 60 days without activity.

## Alternatives considered

- **Merging with a GitHub App or personal access token**, so the merge starts a push run: works, but it stores a credential with write access to the repository where Dependabot runs can read it, and someone has to manage it.
- **Only a weekly deploy:** too slow for a security fix.
- **Calculating the dates in the browser:** adds JavaScript to every page and does nothing for the undeployed merges.
