#!/usr/bin/env bash
# t6 final gate — fresh bytes on the final tree (t5 page head + t8 Home chart row).
set -u
cd "$(dirname "$0")/../../.." || exit 1
export PLAYWRIGHT_BROWSERS_PATH=0
LOG=docs/build/evidence
PORT=${PW_PORT_GATE:-4463}
: > "$LOG/t6-gate-final-summary.txt"
step() {
  local name="$1"; shift
  local start end ec
  start=$(date +%s)
  "$@" > "$LOG/t6-final-$name.log" 2>&1
  ec=$?
  end=$(date +%s)
  printf '%s exit=%s seconds=%s\n' "$name" "$ec" "$((end-start))" | tee -a "$LOG/t6-gate-final-summary.txt"
}
step typecheck pnpm typecheck
step lint pnpm lint
step format pnpm format:check
step vitest pnpm test
step build pnpm build
step playwright env PW_PORT=$PORT pnpm exec playwright test
echo done >> "$LOG/t6-gate-final-summary.txt"
