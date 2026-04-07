# KWOK Dev Environment for ODH Dashboard

Run the ODH Dashboard locally against a fake Kubernetes API -- no real cluster needed.

## Prerequisites

- **Node.js** >= 22 and **npm** >= 10
- **kwokctl** -- install with `brew install kwok`
- **kubectl** or **oc** -- install with `brew install kubectl`

## Quick Start

```bash
# Start everything (KWOK cluster + dashboard):
./kwok-dev/start.sh

# Open in browser:
open http://localhost:4010
```

Press **Ctrl+C** to stop the dashboard.

## Stop & Clean Up

```bash
# Stop dashboard and delete the KWOK cluster:
./kwok-dev/stop.sh

# Stop dashboard but keep the KWOK cluster running:
./kwok-dev/stop.sh --keep
```

## What This Does

1. Creates a lightweight fake Kubernetes cluster using [KWOK](https://kwok.sigs.k8s.io/)
2. Registers all the CRDs that the dashboard expects (ODH, KServe, Kubeflow, Kueue, OpenShift, etc.)
3. Seeds the cluster with baseline resources (namespaces, dashboard config, fake nodes)
4. Starts the dashboard backend (port 4000) and frontend (port 4010)

The dashboard thinks it's talking to a real OpenShift cluster. You can create, read, update, and delete any resource type through the UI.

## How It Works

KWOK runs a real `kube-apiserver` + `etcd` locally (no Docker needed). The dashboard backend connects to it via the standard kubeconfig, and all API calls flow through transparently.

## Customising

- Add more seed resources: put YAML files in `kwok-dev/manifests/seeds/`
- Add more CRDs: put YAML files in `kwok-dev/manifests/crds/`
- Use `kubectl` to interact with the fake cluster directly while it's running
