#!/usr/bin/env bash
#
# Stops the ODH Dashboard dev processes and deletes the KWOK cluster.
#
# Usage:
#   ./kwok-dev/stop.sh              # stop dashboard + delete KWOK cluster
#   ./kwok-dev/stop.sh --keep       # stop dashboard but keep KWOK cluster running
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PIDFILE="${SCRIPT_DIR}/.kwok-dev.pids"
KEEP_CLUSTER=false

if [[ "${1:-}" == "--keep" ]]; then
  KEEP_CLUSTER=true
fi

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
info()  { echo -e "${GREEN}[kwok-dev]${NC} $*"; }
warn()  { echo -e "${YELLOW}[kwok-dev]${NC} $*"; }

CLUSTER_NAME="odh-dashboard"

# ── stop dashboard processes ──────────────────────────────────────────────────

if [[ -f "${PIDFILE}" ]]; then
  read -r BACKEND_PID FRONTEND_PID SAVED_CLUSTER <"${PIDFILE}" 2>/dev/null || true
  CLUSTER_NAME="${SAVED_CLUSTER:-${CLUSTER_NAME}}"

  for pid in ${FRONTEND_PID:-} ${BACKEND_PID:-}; do
    if [[ -n "${pid}" ]] && kill -0 "${pid}" 2>/dev/null; then
      info "Stopping process ${pid}..."
      kill -TERM "${pid}" 2>/dev/null || true
    fi
  done

  rm -f "${PIDFILE}"
fi

# Kill any remaining processes on dashboard ports
for port in 4010 4000; do
  pids=$(lsof -ti:${port} 2>/dev/null || true)
  if [[ -n "${pids}" ]]; then
    info "Killing remaining processes on port ${port}..."
    echo "${pids}" | xargs kill -9 2>/dev/null || true
  fi
done

info "Dashboard processes stopped."

# ── delete KWOK cluster ──────────────────────────────────────────────────────

if [[ "${KEEP_CLUSTER}" == true ]]; then
  info "Keeping KWOK cluster '${CLUSTER_NAME}' (--keep flag)."
  exit 0
fi

if ! command -v kwokctl &>/dev/null; then
  warn "kwokctl not found -- cannot delete cluster."
  exit 0
fi

if kwokctl get clusters 2>/dev/null | grep -q "^${CLUSTER_NAME}$"; then
  info "Deleting KWOK cluster '${CLUSTER_NAME}'..."
  kwokctl delete cluster --name="${CLUSTER_NAME}" 2>&1 | while IFS= read -r line; do
    echo "  ${line}"
  done
  info "Cluster deleted."
else
  info "No KWOK cluster named '${CLUSTER_NAME}' found."
fi

info "All cleaned up."
