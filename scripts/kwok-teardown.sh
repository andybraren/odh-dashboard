#!/usr/bin/env bash
#
# Tears down the KWOK cluster created by kwok-setup.sh.
#
set -euo pipefail

CLUSTER_NAME="${KWOK_CLUSTER_NAME:-odh-dashboard}"

if ! command -v kwokctl &>/dev/null; then
  echo "ERROR: kwokctl is not installed — nothing to tear down."
  exit 1
fi

if kwokctl get clusters 2>/dev/null | grep -q "^${CLUSTER_NAME}$"; then
  echo "Deleting KWOK cluster '${CLUSTER_NAME}'..."
  kwokctl delete cluster --name="${CLUSTER_NAME}"
  echo "Cluster '${CLUSTER_NAME}' deleted."
else
  echo "No KWOK cluster named '${CLUSTER_NAME}' found — nothing to do."
fi
