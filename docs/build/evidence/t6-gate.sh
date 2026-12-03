#!/usr/bin/env bash
# t6 verification gate — fresh bytes, isolated Playwright preview (verifier-owned).
set -u
cd "$(dirname "$0")/../../.." || exit 1
export PLAYWRIGHT_BROWSERS_PATH=0
LOG=docs/build/evidence
PORT=4431
: > "$LOG/t6-gate-summary.txt"
step() {
  local name="$1"; shift
  local start end ec
  start=$(date +%s)
  "$@" > "$LOG/t6-$name.log" 2>&1
  ec=$?
  end=$(date +%s)
  printf '%s exit=%s seconds=%s\n' "$name" "$ec" "$((end-start))" | tee -a "$LOG/t6-gate-summary.txt"
}
step typecheck pnpm typecheck
step lint pnpm lint
step format pnpm format:check
step vitest pnpm test
step build pnpm build
step playwright env PW_PORT=$PORT pnpm exec playwright test
echo done >> "$LOG/t6-gate-summary.txt"
