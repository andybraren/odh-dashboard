#!/usr/bin/env bash
#
# ODH Dashboard + KWOK Dev Environment
#
# Starts a fake Kubernetes API (via KWOK) and the ODH Dashboard against it.
# No real cluster, no oc login, no configuration needed.
#
# Usage:
#   ./kwok-dev/start.sh                              # auto-detects repo in parent dir
#   ./kwok-dev/start.sh /path/to/odh-dashboard       # explicit repo path
#
# Stop with Ctrl+C -- it cleans up automatically.
# Or use:  ./kwok-dev/stop.sh
#
set -euo pipefail

# ── locate paths ──────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MANIFESTS_DIR="${SCRIPT_DIR}/manifests"

# Repo path: explicit arg, or parent of this script's directory
REPO_DIR="${1:-$(cd "${SCRIPT_DIR}/.." && pwd)}"

if [[ ! -f "${REPO_DIR}/package.json" ]]; then
  echo "ERROR: Cannot find odh-dashboard repo at: ${REPO_DIR}"
  echo "Usage: $0 [/path/to/odh-dashboard]"
  exit 1
fi

CLUSTER_NAME="odh-dashboard"
KWOK_CONTEXT="kwok-${CLUSTER_NAME}"

# ── colours ───────────────────────────────────────────────────────────────────

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
info()  { echo -e "${GREEN}[kwok-dev]${NC} $*"; }
warn()  { echo -e "${YELLOW}[kwok-dev]${NC} $*"; }
error() { echo -e "${RED}[kwok-dev]${NC} $*"; }

# ── pre-flight checks ────────────────────────────────────────────────────────

info "Checking dependencies..."

if ! command -v kwokctl &>/dev/null; then
  error "kwokctl is not installed."
  echo ""
  echo "  Install via Homebrew:  brew install kwok"
  echo "  Or see: https://kwok.sigs.k8s.io/docs/user/installation/"
  echo ""
  exit 1
fi

if command -v kubectl &>/dev/null; then
  KUBECTL=kubectl
elif command -v oc &>/dev/null; then
  KUBECTL=oc
else
  error "Neither kubectl nor oc is installed."
  echo "  Install via Homebrew:  brew install kubectl"
  exit 1
fi

if ! command -v node &>/dev/null; then
  error "Node.js is not installed (required >= 22)."
  exit 1
fi

if ! command -v npm &>/dev/null; then
  error "npm is not installed."
  exit 1
fi

HAS_GO=false
if command -v go &>/dev/null; then
  HAS_GO=true
fi

info "Dependencies OK  (kwokctl, ${KUBECTL}, node $(node -v), npm${HAS_GO:+, go $(go version | awk '{print $3}')})"

# ── create KWOK cluster ──────────────────────────────────────────────────────

if kwokctl get clusters 2>/dev/null | grep -q "^${CLUSTER_NAME}$"; then
  info "KWOK cluster '${CLUSTER_NAME}' already exists -- reusing."
else
  info "Creating KWOK cluster '${CLUSTER_NAME}'..."
  kwokctl create cluster --name="${CLUSTER_NAME}" --wait=120s 2>&1 | while IFS= read -r line; do
    echo -e "  ${CYAN}${line}${NC}"
  done
  info "Cluster created."
fi

$KUBECTL config use-context "${KWOK_CONTEXT}" >/dev/null 2>&1
info "Kubernetes context: ${KWOK_CONTEXT}"

# ── apply CRDs ────────────────────────────────────────────────────────────────

info "Applying CRDs..."
for f in "${MANIFESTS_DIR}/crds/"*.yaml; do
  $KUBECTL apply -f "$f" 2>&1 | grep -v "^$" | while IFS= read -r line; do
    echo "  ${line}"
  done || true
done

info "Waiting for CRDs to become established..."
sleep 3

# ── apply seed resources ──────────────────────────────────────────────────────

info "Applying seed resources..."
for f in "${MANIFESTS_DIR}/seeds/"*.yaml; do
  $KUBECTL apply -f "$f" 2>&1 | grep -v "^$" | while IFS= read -r line; do
    echo "  ${line}"
  done || true
done

info "KWOK cluster is ready."

# ── ProjectRequest controller ─────────────────────────────────────────────────
# On real OpenShift, creating a ProjectRequest is a virtual API that triggers
# Namespace + Project creation as a side effect. Our CRD stub just stores the
# object. This Node.js controller uses a persistent API watch connection to
# react within milliseconds and create the Namespace + Project before the
# dashboard's follow-up HTTP call arrives.

NODE_PATH="${REPO_DIR}/node_modules" node "${SCRIPT_DIR}/projectrequest-controller.js" &
PR_WATCHER_PID=$!

# ── npm install if needed ─────────────────────────────────────────────────────

if [[ ! -d "${REPO_DIR}/node_modules" ]]; then
  info "Running npm install (first time)..."
  (cd "${REPO_DIR}" && npm install)
fi

if [[ ! -d "${REPO_DIR}/packages/gen-ai/frontend/node_modules" ]]; then
  info "Installing gen-ai frontend dependencies..."
  (cd "${REPO_DIR}/packages/gen-ai" && npm run install:module)
fi

# ── cleanup handler ───────────────────────────────────────────────────────────

BACKEND_PID=""
FRONTEND_PID=""
BFF_PID=""
MF_PIDS=()

cleanup() {
  echo ""
  info "Shutting down..."

  for pid_var in PR_WATCHER_PID FRONTEND_PID BACKEND_PID BFF_PID; do
    pid="${!pid_var}"
    if [[ -n "${pid}" ]] && kill -0 "${pid}" 2>/dev/null; then
      kill -TERM "${pid}" 2>/dev/null
      wait "${pid}" 2>/dev/null || true
    fi
  done

  for pid in "${MF_PIDS[@]}"; do
    if [[ -n "${pid}" ]] && kill -0 "${pid}" 2>/dev/null; then
      kill -TERM "${pid}" 2>/dev/null
      wait "${pid}" 2>/dev/null || true
    fi
  done

  # Kill any remaining processes on the ports
  lsof -ti:4010 2>/dev/null | xargs kill -9 2>/dev/null || true
  lsof -ti:4000 2>/dev/null | xargs kill -9 2>/dev/null || true
  lsof -ti:9102 2>/dev/null | xargs kill -9 2>/dev/null || true
  lsof -ti:8080 2>/dev/null | xargs kill -9 2>/dev/null || true

  info "Dashboard stopped."
  info "KWOK cluster '${CLUSTER_NAME}' is still running."
  info "To delete it:  ./kwok-dev/stop.sh"
}

trap cleanup EXIT INT TERM

# ── start backend ─────────────────────────────────────────────────────────────

info "Starting backend on port 4000..."

export OC_PROJECT=opendatahub
export APP_ENV=development
export NODE_ENV=development
export BACKEND_PORT=4000
export NODE_TLS_REJECT_UNAUTHORIZED=0

(cd "${REPO_DIR}/backend" && npm run start:dev 2>&1 | sed 's/^/[backend]  /') &
BACKEND_PID=$!

# ── start frontend ────────────────────────────────────────────────────────────

info "Starting frontend on port 4010..."

export FRONTEND_PORT=4010

(cd "${REPO_DIR}/frontend" && npm run start:dev 2>&1 | sed 's/^/[frontend] /') &
FRONTEND_PID=$!

# ── start Module Federation remotes ──────────────────────────────────────────

MF_REMOTE_INFO=""

start_mf_remote() {
  local name="$1" port="$2" dir="$3"
  if [[ -d "${REPO_DIR}/${dir}" ]]; then
    info "Starting MF remote '${name}' on port ${port}..."
    (cd "${REPO_DIR}/${dir}" && DEPLOYMENT_MODE=federated PORT="${port}" npm run start:dev 2>&1 | sed "s/^/[${name}] /") &
    MF_PIDS+=($!)
    MF_REMOTE_INFO="${MF_REMOTE_INFO}\n  ${name}:      ${CYAN}http://localhost:${port}${NC}"
  else
    warn "MF remote '${name}' directory not found: ${dir}"
  fi
}

start_mf_remote "gen-ai" 9102 "packages/gen-ai/frontend"

# ── start Gen AI BFF (Go backend) ────────────────────────────────────────────

BFF_INFO=""

if [[ "${HAS_GO}" == true ]] && [[ -d "${REPO_DIR}/packages/gen-ai/bff" ]]; then
  info "Starting Gen AI BFF on port 8080 (mock mode)..."
  (cd "${REPO_DIR}/packages/gen-ai/bff" && \
    make run \
      PORT=8080 \
      LOG_LEVEL=info \
      MOCK_LS_CLIENT=true \
      MOCK_K8S_CLIENT=true \
      MOCK_MCP_CLIENT=true \
      MOCK_MAAS_CLIENT=true \
      MOCK_MLFLOW_CLIENT=true \
      LLAMA_STACK_URL="" \
      MAAS_URL="" \
      MLFLOW_URL="" \
      DISTRIBUTION_NAME="rh-dev" \
    2>&1 | sed 's/^/[gen-ai-bff] /') &
  BFF_PID=$!
  BFF_INFO="\n  gen-ai BFF:  ${CYAN}http://localhost:8080${NC}  (mock mode)"
else
  if [[ "${HAS_GO}" != true ]]; then
    warn "Go is not installed -- skipping Gen AI BFF."
    warn "  Install via Homebrew:  brew install go"
  fi
  BFF_INFO="\n  gen-ai BFF:  ${YELLOW}not running${NC} (Go not installed)"
fi

# ── wait ──────────────────────────────────────────────────────────────────────

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  ODH Dashboard + KWOK Dev Environment${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "  Dashboard:  ${CYAN}http://localhost:4010${NC}"
echo -e "  Backend:    ${CYAN}http://localhost:4000${NC}"
echo -e "  K8s API:    via KWOK cluster '${CLUSTER_NAME}'"
echo -e "  Namespace:  opendatahub"
if [[ -n "${MF_REMOTE_INFO}" ]]; then
  echo ""
  echo -e "  Module Federation remotes:"
  echo -e "${MF_REMOTE_INFO}"
  echo -e "${BFF_INFO}"
fi
echo ""
echo -e "  Press ${YELLOW}Ctrl+C${NC} to stop the dashboard."
echo -e "  Run ${YELLOW}./kwok-dev/stop.sh${NC} to also delete the KWOK cluster."
echo ""

wait
