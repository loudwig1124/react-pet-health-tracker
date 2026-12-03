#!/usr/bin/env bash
# t21 re-run gate (attempt 2, after the t29 calendar pointer fix).
set -u
cd "$(dirname "$0")/../../.." || exit 1
export PLAYWRIGHT_BROWSERS_PATH=0
LOG=docs/build/evidence
PORT=${PW_PORT_GATE:-4611}
: > "$LOG/t21-gate2-summary.txt"
step() {
  local name="$1"; shift
  local start end ec
  start=$(date +%s)
  "$@" > "$LOG/t21-$name.log" 2>&1
  ec=$?
  end=$(date +%s)
  printf '%s exit=%s seconds=%s\n' "$name" "$ec" "$((end-start))" | tee -a "$LOG/t21-gate2-summary.txt"
}
step typecheck pnpm typecheck
step lint pnpm lint
step format pnpm format:check
step vitest pnpm test
step build pnpm build
step playwright env PW_PORT=$PORT pnpm exec playwright test --workers=1
echo done >> "$LOG/t21-gate2-summary.txt"
