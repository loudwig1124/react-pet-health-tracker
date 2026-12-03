#!/usr/bin/env bash
# t27 gate — mobile P3 audit (desktop unchanged), fresh bytes.
set -u
cd "$(dirname "$0")/../../.." || exit 1
export PLAYWRIGHT_BROWSERS_PATH=0
LOG=docs/build/evidence
PORT=${PW_PORT_GATE:-4631}
: > "$LOG/t27-gate-summary.txt"
step() {
  local name="$1"; shift
  local start end ec
  start=$(date +%s)
  "$@" > "$LOG/t27-$name.log" 2>&1
  ec=$?
  end=$(date +%s)
  printf '%s exit=%s seconds=%s\n' "$name" "$ec" "$((end-start))" | tee -a "$LOG/t27-gate-summary.txt"
}
step typecheck pnpm typecheck
step lint pnpm lint
step format pnpm format:check
step vitest env PLAYWRIGHT_BROWSERS_PATH=0 pnpm test -- --maxWorkers=2
step build pnpm build
step playwright env PW_PORT=$PORT pnpm exec playwright test --workers=1
echo done >> "$LOG/t27-gate-summary.txt"
