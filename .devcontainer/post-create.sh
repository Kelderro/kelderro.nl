#!/bin/bash
# Runs as node, once, after the container is created.
set -euo pipefail

# Files that husky generated on Windows belong to root in the container, and husky can't
# overwrite them. pnpm skips husky when the dependencies are already installed, so call it.
rm -rf .husky/_
pnpm install --frozen-lockfile
pnpm exec husky
pnpm run build
