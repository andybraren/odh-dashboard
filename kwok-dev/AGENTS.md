# KWOK Dev Environment -- Agent Reference

This document explains how the KWOK-based local development environment works so that an agent can reason about it, extend it, or debug issues.

## What This Is

The `kwok-dev/` folder is a **self-contained** toolkit that runs the ODH Dashboard against a fake Kubernetes API server powered by [KWOK](https://kwok.sigs.k8s.io/). It does not modify any files in the dashboard repo itself.

## How It Works

```
start.sh
  1. Creates a KWOK cluster (kwokctl create cluster --name=odh-dashboard)
     -> Runs a real kube-apiserver + etcd locally, no Docker needed
     -> Merges context "kwok-odh-dashboard" into ~/.kube/config
  2. Applies CRD manifests (manifests/crds/*.yaml)
     -> Registers all custom resource types the dashboard expects
  3. Applies seed resources (manifests/seeds/*.yaml, alphabetical order)
     -> Creates namespaces, RBAC, config objects the backend needs at startup
  4. Starts the backend (port 4000) and frontend (port 4010) as child processes
     -> Sets OC_PROJECT=opendatahub, APP_ENV=development, NODE_ENV=development
  5. Starts Module Federation remote dev servers (e.g. gen-ai on port 9102)
     -> Backend proxies /_mf/<name>/* to the remote's local port
  6. Ctrl+C triggers cleanup: kills child processes + anything on ports 4000/4010/9102
     -> The KWOK cluster stays running (stop.sh deletes it)
```

## Key Architecture Decisions

**No repo modifications.** The scripts set environment variables (`OC_PROJECT`, `APP_ENV`, etc.) that the dashboard's existing dotenv chain would normally read from `.env.local`. The backend's `KubeConfig.loadFromDefault()` in `backend/src/plugins/kube.ts` picks up the KWOK context automatically from `~/.kube/config`.

**ProjectRequest controller.** OpenShift's `ProjectRequest` is not a normal CRD -- it's a virtual API endpoint where POSTing triggers the API server to create a Namespace + Project as a side effect. Our CRD stub just stores the object. A background Node.js process (`projectrequest-controller.js`) uses `@kubernetes/client-node`'s Watch API to maintain a persistent connection to the API server. When a new ProjectRequest CR appears, the watch callback fires in-process and immediately creates the Namespace + Project over the same keep-alive connection. This is fast enough (~5ms) to beat the dashboard frontend's follow-up namespace-labeling call (~35ms window). A shell-based `kubectl --watch` approach was tried first but is too slow -- spawning a `kubectl create namespace` subprocess adds ~30ms of overhead, losing the race every time.

**RBAC is wide open.** `seeds/01-rbac.yaml` grants `cluster-admin` to all users including `system:unauthenticated`. This is necessary because the backend's K8s proxy (`backend/src/routes/api/k8s/index.ts`) forwards frontend requests to the API server. In dev mode, the proxy uses `kc.applyToRequest()` for auth, but the proxied HTTP requests don't carry the client certificate -- they arrive as `system:anonymous`. Without the permissive RBAC, every proxied request returns 403.

**CRDs use `x-kubernetes-preserve-unknown-fields: true`.** This means the API server accepts any shape of CR without validation. Good enough for dev; the dashboard's own TypeScript types enforce structure on the client side.

**Seed ordering matters.** Files are applied alphabetically. Namespaces (`00-`) must exist before namespaced resources (`10-`). RBAC (`01-`) should be applied early so subsequent seed applies don't hit permissions issues.

## File Layout

```
kwok-dev/
├── start.sh                        # Start KWOK + dashboard (single command)
├── stop.sh                         # Stop dashboard + delete cluster
├── README.md                       # User-facing docs
├── AGENTS.md                       # This file (agent-facing docs)
└── manifests/
    ├── crds/                       # CRD definitions (kubectl apply order doesn't matter)
    │   ├── gateway.yaml            # Gateway API: Gateway, HTTPRoute
    │   ├── kserve.yaml             # KServe: ServingRuntime, InferenceService, LLMInferenceService, LLMInferenceServiceConfig
    │   ├── kubeflow.yaml           # Kubeflow/Ray: Notebook, TrainJob, ClusterTrainingRuntime, RayJob, RayCluster
    │   ├── kueue.yaml              # Kueue: ClusterQueue, LocalQueue, Workload, WorkloadPriorityClass
    │   ├── opendatahub.yaml        # ODH: OdhDashboardConfig, OdhApplication, OdhDocument, AcceleratorProfile, HardwareProfile, DataScienceCluster, DSPA, Auth, NIMAccount, TrustyAI, FeatureStore, MaaSModelRef, ModelRegistry
    │   ├── openshift.yaml          # OpenShift: Project, ProjectRequest, Route, User, Group, ImageStream, BuildConfig, Build, Template, ConsoleLink, OdhQuickStart, ClusterVersion, Subscription, ClusterServiceVersion
    │   └── widgets.yaml            # Demo: Widget
    └── seeds/                      # Seed resources (applied alphabetically)
        ├── 00-namespaces.yaml      # opendatahub + openshift-console namespaces
        ├── 01-rbac.yaml            # cluster-admin for all users
        ├── 10-auth.yaml            # Auth CR (adminGroups, allowedGroups)
        ├── 10-clusterversion.yaml  # Fake ClusterVersion (cluster ID)
        ├── 10-console-config.yaml  # Console branding ConfigMap
        ├── 10-dashboard-config.yaml# OdhDashboardConfig with feature flags
        ├── 10-datasciencecluster.yaml # DataScienceCluster with status
        ├── 10-projects.yaml        # Fake OpenShift Project resources
        ├── 10-widgets.yaml         # Demo: Widget CRs (5 sample widgets)
        └── 20-fake-node.yaml       # KWOK-managed node with GPU capacity
```

## Common Agent Tasks

### Adding a new CRD

When the dashboard adds a new custom resource type:

1. Find the group, version, plural, kind, and scope from the frontend model (`frontend/src/api/models/`) or backend usage.
2. Add a CRD entry to the appropriate file in `manifests/crds/`. Use this template:

```yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: <plural>.<group>
spec:
  group: <group>
  names:
    kind: <Kind>
    listKind: <Kind>List
    plural: <plural>
    singular: <singular>
  scope: Namespaced  # or Cluster
  versions:
    - name: <version>
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          x-kubernetes-preserve-unknown-fields: true
```

If the group ends in `.k8s.io` or `.networking.k8s.io`, add the annotation `api-approved.kubernetes.io` with any URL value -- the API server requires it for protected groups.

3. If the backend expects an instance of this resource at startup (check `backend/src/plugins/kube.ts` and `backend/src/utils/resourceUtils.ts`), add a seed resource in `manifests/seeds/`.

### Adding seed data

Create a YAML file in `manifests/seeds/`. Use the numeric prefix convention:
- `00-` for namespaces
- `01-` for RBAC
- `10-` for everything else
- `20-` for resources that depend on other seeds (nodes, pods, etc.)

### Debugging startup errors

The backend logs errors for any K8s resource it can't fetch. These are typically:
- **404** -- The CRD doesn't exist. Add it to `manifests/crds/`.
- **403** -- Auth issue. Should not happen if `01-rbac.yaml` is applied. Check that the KWOK cluster context is active.
- **Connection refused** -- The KWOK cluster isn't running. Run `kwokctl get clusters` to check.

### Ports

| Port | Service |
|------|---------|
| 4000 | Dashboard backend (Fastify) |
| 4010 | Dashboard frontend (webpack dev server) |
| 8080 | Gen AI BFF (Go, mock mode) |
| 9102 | Gen AI MF remote (webpack dev server) |
| Dynamic | KWOK kube-apiserver (check `~/.kube/config` for the `kwok-odh-dashboard` cluster server URL) |

### Environment variables set by start.sh

| Variable | Value | Why |
|----------|-------|-----|
| `OC_PROJECT` | `opendatahub` | The backend reads this for the dashboard namespace in dev mode (`backend/src/plugins/kube.ts`) |
| `APP_ENV` | `development` | Enables `DEV_MODE` in the backend -- skips OAuth, uses kubeconfig token |
| `NODE_ENV` | `development` | Standard Node.js dev mode |
| `BACKEND_PORT` | `4000` | Backend listen port |
| `FRONTEND_PORT` | `4010` | Frontend dev server port |
| `NODE_TLS_REJECT_UNAUTHORIZED` | `0` | KWOK's kube-apiserver uses self-signed certs |

### Adding a Module Federation remote

To start additional MF remotes alongside the dashboard, add a `start_mf_remote` call in `start.sh`. The function signature is:

```bash
start_mf_remote "<display-name>" <port> "<relative/path/to/frontend>"
```

The port and path come from the package's `module-federation.local` config in its root `package.json`.

The backend automatically discovers all workspace packages with a `module-federation` key and proxies `/_mf/<name>/*` to `localhost:<port>` in dev mode. Adding the `start_mf_remote` call just launches the dev server that serves the remote entry and chunks.

### Adding or modifying pages and demo content

**Always use KWOK manifests for dummy/demo data -- never hardcode mock data in the frontend.**

When adding new pages, features, or demo resources to the dashboard:

1. **Define the CRD** in `manifests/crds/` so the KWOK API server knows about the resource type. Use the `x-kubernetes-preserve-unknown-fields: true` pattern -- it accepts any shape of CR without needing a full OpenAPI schema.

2. **Add seed instances** in `manifests/seeds/10-<resource>.yaml` with realistic sample data. These are applied automatically by `start.sh` on cluster startup. The KWOK API server stores them in etcd and serves them via standard K8s API endpoints (list, get, watch, create, update, delete).

3. **Define a `K8sModelCommon`** in `frontend/src/api/models/` (e.g., in `odh.ts`) with the `apiVersion`, `apiGroup`, `kind`, and `plural` matching the CRD.

4. **Add TypeScript types** in `frontend/src/k8sTypes.ts` extending `K8sResourceCommon` for the resource shape.

5. **Create API functions** in `frontend/src/api/k8s/<resource>.ts` using `k8sListResource` / `k8sGetResource` from `@openshift/dynamic-plugin-sdk-utils`, and export them from `frontend/src/api/index.ts`.

6. **Create a watch hook** in `frontend/src/utilities/useWatch<Resource>.ts` using `useK8sWatchResourceList` + `groupVersionKind(<Model>)`. This gives you a reactive `[data, loaded, error]` tuple that auto-updates via WebSocket.

7. **Use the watch hook in page components** -- never import mock data files. The KWOK API server is the single source of truth.

**Why this matters:** Hardcoded mock data in the frontend creates a parallel data source that drifts from what the real API serves. By using KWOK manifests, the full stack is exercised -- the frontend talks to the backend proxy, which talks to the real kube-apiserver, which returns real K8s resources from etcd. This catches API wiring issues, serialization bugs, and auth problems that mock data hides.

**Example (Widgets):** The Widgets page (`frontend/src/pages/widgets/`) demonstrates this pattern end-to-end:
- CRD: `manifests/crds/widgets.yaml`
- Seeds: `manifests/seeds/10-widgets.yaml` (5 sample Widget CRs)
- Model: `WidgetModel` in `frontend/src/api/models/odh.ts`
- Type: `WidgetKind` in `frontend/src/k8sTypes.ts`
- API: `frontend/src/api/k8s/widgets.ts` (list + get)
- Watch hook: `frontend/src/utilities/useWatchWidgets.ts`
- Pages: `WidgetsList.tsx` (list view) and `WidgetDetails.tsx` (detail view with tabs)

To adjust demo content (add/remove resources, change statuses, modify fields), edit the seed YAML in `manifests/seeds/` -- not frontend code. After editing, either restart the KWOK cluster (`./kwok-dev/stop.sh && ./kwok-dev/start.sh`) or apply changes live with `kubectl apply -f kwok-dev/manifests/seeds/10-widgets.yaml`.

### Limitations

- **No controllers.** Pods, Deployments, etc. created through the UI will be stored in etcd but won't progress through lifecycle states (no kubelet, no controller-manager reconciliation). KWOK's kwok-controller only manages Node heartbeats.
- **No OAuth/SSO.** Dev mode uses the kubeconfig token directly. The backend's OAuth impersonation (`/api/dev-impersonate`) won't work against KWOK.
- **OpenShift CRDs are stubs.** They accept any payload but have no admission webhooks or defaulting. Behavior may differ from a real OpenShift cluster.
- **Gen AI BFF runs in mock mode.** All external clients (Llama Stack, MCP, MaaS, MLflow) are mocked. The BFF requires Go >= 1.24; if Go is not installed, the BFF is skipped and GenAI API calls will fail.
