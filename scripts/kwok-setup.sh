#!/usr/bin/env bash
#
# Sets up a KWOK (Kubernetes WithOut Kubelet) cluster pre-loaded with the CRDs
# and seed resources that the ODH Dashboard expects.
#
# Usage:
#   ./scripts/kwok-setup.sh            # create cluster + apply CRDs + seed data
#   source ./scripts/kwok-setup.sh     # same, but also exports KUBECONFIG into your shell
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLUSTER_NAME="${KWOK_CLUSTER_NAME:-odh-dashboard}"
KWOK_CONTEXT="kwok-${CLUSTER_NAME}"

# ---------- pre-flight ----------

if ! command -v kwokctl &>/dev/null; then
  echo "ERROR: kwokctl is not installed."
  echo ""
  echo "Install via Homebrew:"
  echo "  brew install kwok"
  echo ""
  echo "Or see https://kwok.sigs.k8s.io/docs/user/installation/"
  exit 1
fi

if command -v kubectl &>/dev/null; then
  KUBECTL=kubectl
elif command -v oc &>/dev/null; then
  KUBECTL=oc
else
  echo "ERROR: Neither kubectl nor oc is installed."
  echo "  brew install kubectl"
  exit 1
fi

# ---------- cluster lifecycle ----------

if kwokctl get clusters 2>/dev/null | grep -q "^${CLUSTER_NAME}$"; then
  echo "KWOK cluster '${CLUSTER_NAME}' already exists — reusing."
else
  echo "Creating KWOK cluster '${CLUSTER_NAME}'..."
  kwokctl create cluster --name="${CLUSTER_NAME}" --wait=120s
  echo "Cluster '${CLUSTER_NAME}' created."
fi

# kwokctl merges into the default kubeconfig and sets the current context
$KUBECTL config use-context "${KWOK_CONTEXT}" >/dev/null 2>&1

export KUBECONFIG="${KUBECONFIG:-${HOME}/.kube/config}"
echo "KUBECONFIG=${KUBECONFIG}"
echo "Context:    ${KWOK_CONTEXT}"

# ---------- apply CRDs ----------

echo ""
echo "Applying CRDs..."
APPLY_ERRORS=0
for f in "${SCRIPT_DIR}/kwok/crds/"*.yaml; do
  echo "  $(basename "$f")"
  if ! $KUBECTL apply -f "$f" 2>&1 | sed 's/^/    /'; then
    APPLY_ERRORS=$((APPLY_ERRORS + 1))
  fi
done

if [[ ${APPLY_ERRORS} -gt 0 ]]; then
  echo "WARNING: ${APPLY_ERRORS} CRD file(s) had errors (non-critical, continuing)."
fi

# Give the API server a moment to register the new CRDs
echo "Waiting for CRDs to become established..."
sleep 3

# ---------- apply seed resources ----------

echo ""
echo "Applying seed resources..."
for f in "${SCRIPT_DIR}/kwok/seeds/"*.yaml; do
  echo "  $(basename "$f")"
  $KUBECTL apply -f "$f" 2>&1 | sed 's/^/    /' || true
done

# ---------- summary ----------

echo ""
echo "============================================"
echo "  KWOK cluster '${CLUSTER_NAME}' is ready!"
echo "============================================"
echo ""
echo "To use with the dashboard:"
echo "  export KUBECONFIG=${KUBECONFIG}"
echo "  npm run dev"
echo ""
echo "Or simply run:"
echo "  npm run dev:kwok"
echo ""
echo "To tear down:"
echo "  npm run kwok:teardown"
echo ""
