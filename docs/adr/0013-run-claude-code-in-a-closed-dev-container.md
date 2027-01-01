# 13. Run Claude Code in a closed dev container

- Status: Accepted
- Date: 2027-01-01
- Issue: [#243](https://github.com/Kelderro/kelderro.nl/issues/243)

## Context

Claude Code can work on this repository without asking permission for every command, but then a mistake, or an instruction hidden in a web page or a package, runs with everything the user can reach. On Windows that is the whole user profile, including the logins of the GitHub CLI, Azure CLI and Git. Claude Code's own sandbox doesn't run on native Windows.

The existing dev container separated the files, but not much else:

- Its `node` user had passwordless `sudo` for everything.
- It could reach the whole internet.
- VS Code copies the Git configuration of the host into it, and answers requests for the host's Git credentials. It does the latter even when its credential helper is turned off, as long as it is attached.

## Decision

The dev container is closed enough to run Claude Code in without permission prompts. It runs on WSL containers (`wslc`).

- **Firewall:** [`container-init.sh`](../../.devcontainer/container-init.sh) allows HTTPS to a short list of hosts and to GitHub, and DNS to the configured resolver. Everything else is blocked, including SSH and IPv6. It blocks first and opens after that, so an error leaves the container without internet access. It tests itself on every start.
- **No general `sudo`:** `node` can only run that script, without arguments.
- **Browsers in the image:** the Playwright browsers are installed while the image is built, in the version from `pnpm-lock.yaml`. Chromium is downloaded from `storage.googleapis.com`, where anyone can host files, so that host is not on the list.
- **Own Git configuration:** the image has its own identity and no commit signing. GitHub is only used over HTTPS, with the token given to `gh auth login` in the container.
- **Unattended only without VS Code:** [`claude-unattended.ps1`](../../scripts/claude-unattended.ps1) starts Claude Code without prompts. It refuses when the firewall can't be set, when `sudo` is open or when VS Code is attached.

## Consequences

**Good**

- Claude Code can work on its own, without access to the host's files outside this repository or to its logins.
- The container has the same browsers as CI, and `pnpm run check` runs the same lint, format, type and E2E checks.

**Bad**

- **The repository itself is not protected.** It is shared with Windows, so Claude can change or delete anything in it, including files that run on Windows later: `.git/hooks`, `.husky/`, `.vscode/`, `.devcontainer/` and `scripts/`. Review changes to those before using them.
- **The allowed hosts are still a way out.** Anything in the container, including Claude's own login, can be sent to GitHub, or to another site on the same CDN addresses. The container should hold nothing but a limited GitHub token.
- **GitHub decides what the token may do.** The ruleset on `main` requires checks but no approval, so a token that can write contents and pull requests can also merge, and a merge deploys production.
- A new host has to be added to the script, followed by a rebuild. So does a Playwright update.
- Commits made in the container are not signed.

## Alternatives considered

- **Anthropic's reference dev container as it is:** it allows SSH to every host and the whole network of the host, doesn't block IPv6, and opens the firewall while it is being set.
- **Docker Desktop:** does the same as `wslc` here, but is one more thing to install and keep up to date.
- **Claude Code's sandbox in a WSL distribution:** simpler, but WSL can reach the Windows disks by default, and Anthropic doesn't call the sandbox a security boundary.
- **A filtering proxy:** could allow by host name instead of address, which closes the shared CDN gap, but is another service to run and maintain. Worth reconsidering if the list grows.
