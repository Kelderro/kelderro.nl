# 🚀 Portfolio & Business Website

[![Build Status](https://img.shields.io/github/actions/workflow/status/Kelderro/kelderro.nl/ci.yml?branch=main)](https://github.com/Kelderro/kelderro.nl/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/Kelderro/kelderro.nl)](LICENSE)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-orange?logo=cloudflare)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Kelderro/kelderro.nl/badge)](https://scorecard.dev/viewer/?uri=github.com/Kelderro/kelderro.nl)

This is the portfolio and business website for my freelance technical consulting and principal engineering company. Built with [Astro](https://astro.build), it showcases my experience, skills, and services.

## ✨ Features

- Modern, fast, and SEO-friendly static site using Astro
- Content-driven: MDX for engagements
- Responsive design and custom components
- Cloudflare Pages deployment for global speed and reliability
- DevContainer support for consistent development environments

## 🛠️ Development & Usage

### Prerequisites

- [pnpm](https://pnpm.io/) (recommended)
- [Docker](https://www.docker.com/), [Podman](https://podman.io/), or any compatible container runtime (for DevContainer)

### 🧪 Automated Testing

End-to-end and integration tests are written with [Playwright](https://playwright.dev/).

- Test files are located in the `tests/` directory.
- To run the tests in visible browsers:
    ```sh
    pnpm test
    ```
- To run lint, format check, type check and all tests without visible browsers:
    ```sh
    pnpm run check
    ```
- The tests tagged `@smoke` also run against deployments. Set `PLAYWRIGHT_BASE_URL` to run only those, in Chromium, without local servers:
    ```sh
    PLAYWRIGHT_BASE_URL=https://kelderro.nl pnpm exec playwright test
    ```

### 📝 License

**Code (Technical Aspects):**
All code in this repository is licensed under the MIT License. You are free to use, modify, and reuse any technical or code aspects of this project, including for commercial purposes.

**Content (Text, Images, Portfolio Items):**
All written content, images, and portfolio items are licensed under the Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0) license. You may not copy the content one-to-one or use it for commercial purposes, but you may take inspiration for your own projects.

See the [LICENSE](LICENSE) file for full details.

### Getting Started (with DevContainer)

1. With WSL containers (`wslc`, WSL 3.0.5 or later) instead of Docker, set `dev.containers.dockerPath` to `wslc` in the VS Code user settings.
2. Open the project in VS Code and reopen in DevContainer when prompted. This installs the dependencies and builds the site.
3. Start the local development server:
    ```sh
    pnpm run dev
    ```
4. Visit the local site at the URL shown in the terminal (e.g., http://localhost:4321).

### Claude Code in the DevContainer

The container has [Claude Code](https://code.claude.com/docs) and a firewall. While VS Code is attached, it shares the Git logins of the host with the container. [ADR 0013](docs/adr/0013-run-claude-code-in-a-closed-dev-container.md) lists what else is not protected.

- **With permission prompts:** run `claude` in a terminal in VS Code. Log in the first time.
- **Without permission prompts:** close VS Code, then run this in PowerShell 7 on Windows:
    ```powershell
    ./scripts/claude-unattended.ps1
    ```
- **Access to GitHub**, if Claude should push: create a fine-grained token for only this repository, with read and write access to contents and pull requests, and give it to `gh auth login` in the container.
- **Update Claude Code:** run _Dev Containers: Rebuild Container Without Cache_.
- **Blocked host:** add it to `.devcontainer/container-init.sh` and rebuild.

### Running Locally (without DevContainer)

1. Clone the repository
2. Install dependencies with `pnpm install`
3. Run `pnpm run dev`

### Build for Production

```
pnpm run build
```

### Preview Production Build

```
pnpm run preview
```

## 🏗️ Architecture

The site is a static Astro build, deployed to Cloudflare Pages by GitHub Actions. Every pull request from this repository gets a preview deployment, which Lighthouse and the smoke tests check before merge. Every push to `main` deploys production, which they check again. So do the scheduled and manual runs. When the smoke tests keep failing in production, CI rolls production back to the deployment that was live before.

```mermaid
flowchart LR
    pr[Pull request] --> build
    main["Push to main,<br/>schedule or manual run"] --> build
    build["Build and Deploy<br/>lint, format check,<br/>type check, astro build"]
    e2e["E2E tests<br/>Playwright against<br/>local servers"]
    pr --> e2e
    build -->|"wrangler pages deploy<br/>(pull request)"| preview[Preview deployment]
    build -->|"wrangler pages deploy<br/>(main)"| prod["Production<br/>kelderro.nl"]
    preview --> lhPreview["Lighthouse CI<br/>+ smoke tests"]
    prod --> lhProd["Lighthouse CI<br/>+ smoke tests"]
    lhProd -->|"smoke tests fail twice"| rollback["Roll back production<br/>+ open an issue"]
```

- **Astro, static output.** Pages are built ahead of time, with a hash-based Content-Security-Policy per page. Content lives in MDX under `src/content/`. See [ADR 0005](docs/adr/0005-astro-static-build.md).
- **Cloudflare Pages.** CI builds once and deploys that build. Pages' own production builds are off. Pages still builds previews as an extra check. Dependabot and fork pull requests get no CI preview, because the deploy needs secrets. For Dependabot, CI checks the preview Pages builds itself instead (ADR 0011). Fork pull requests get none. See [ADR 0006](docs/adr/0006-cloudflare-pages-hosting-and-previews.md).
- **CI verifies, never rewrites.** Lint and formatting are fixed locally by the pre-commit hook. CI only checks, so required checks always report on the PR's HEAD. See [ADR 0008](docs/adr/0008-ci-verifies-never-rewrites-pr-head.md).
- **Lighthouse on previews and production.** Core Web Vitals, page weight and third-party budgets, plus a check of the security headers in `public/_headers`. See [ADR 0009](docs/adr/0009-lighthouse-on-previews-and-production.md).
- **Smoke tests and automatic rollback.** The `@smoke` Playwright tests check every page, the redirects, the service worker and the privacy promise on the real deployment. Dependabot pull requests are checked on the preview that Pages' Git integration builds. A consistent failure in production rolls back. See [ADR 0011](docs/adr/0011-smoke-test-deployments-and-roll-back-production.md).
- **Deploys without a push.** Production is also rebuilt on a schedule and after automatic Dependabot merges, unless it was rolled back. See [ADR 0012](docs/adr/0012-deploy-production-without-a-push.md).
- **No error-monitoring SDK.** Sentry was removed, because it added maintenance and, once enabled, page weight and a new third party, for little benefit on a static site. See [ADR 0010](docs/adr/0010-remove-sentry.md), which supersedes [ADR 0007](docs/adr/0007-sentry-is-opt-in.md).
- **Cookieless analytics.** Cloudflare Web Analytics in production builds only, with no consent banner needed. See [ADR 0002](docs/adr/0002-cookieless-analytics-without-consent-banner.md).
- **Infrastructure as code.** The Pages project, DNS and zone settings are managed with OpenTofu in [`infra/`](infra/README.md). See [ADR 0003](docs/adr/0003-manage-cloudflare-with-opentofu.md).
- **DevContainer** for a consistent, reproducible development environment.

All decisions are listed in [`docs/adr/`](docs/adr/README.md).

## 🌐 Deployment

GitHub Actions deploys the site to Cloudflare Pages on every push to `main`, after the build has been linted, type-checked and built. Pull requests from this repository get a preview deployment.

Production is also deployed:

- on the first of every month and every Monday, because some dates on the site are calculated when it is built,
- after a Dependabot pull request was merged automatically,
- by hand: Actions → CI → Run workflow, on `main`.

The scheduled and Dependabot deploys stop with an error while production is rolled back. A push to `main` or a manual run deploys anyway.

### Rolling back production

CI rolls back by itself when the smoke tests keep failing after a deploy to `main`, and opens or updates the issue "Production was rolled back automatically". For anything the smoke tests don't catch, such as wrong content:

1. Run the **Rollback production** workflow (Actions → Rollback production → Run workflow). Leave the deployment ID empty to make the production deployment before the live one live again, or enter the ID of a deployment from the Pages dashboard. The run summary says which deployment is live now. Check that the run finished: GitHub cancels a waiting rollback when another deploy joins the queue. If that happened, start it again.
2. Fix or revert the change on `main` in a normal pull request, so it gets a preview and its checks. Until it is merged and deployed, `main` is ahead of production on purpose.

The script behind both, [`scripts/pages-production.mjs`](scripts/pages-production.mjs), also runs locally with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set.

## Credits

- Based on the [Astro Starter Kit: Portfolio](https://github.com/withastro/astro/tree/latest/examples/portfolio)
