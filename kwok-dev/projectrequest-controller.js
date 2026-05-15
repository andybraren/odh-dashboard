#!/usr/bin/env node
//
// Simulates OpenShift's ProjectRequest controller for a KWOK dev cluster.
//
// On real OpenShift, POST to ProjectRequest is a virtual API that synchronously
// creates a Namespace + Project. Our KWOK CRD stub just stores the object.
// This controller watches for new ProjectRequest CRs via a persistent API
// connection and immediately creates the corresponding Namespace + Project
// using the same connection -- fast enough to beat the dashboard's follow-up
// namespace-labeling call (~35ms window).
//
const k8s = require('@kubernetes/client-node');

const kc = new k8s.KubeConfig();
kc.loadFromDefault();

const coreApi = kc.makeApiClient(k8s.CoreV1Api);
const customApi = kc.makeApiClient(k8s.CustomObjectsApi);
const watch = new k8s.Watch(kc);

const seen = new Set();

function startWatch() {
  const path = '/apis/project.openshift.io/v1/projectrequests';

  watch
    .watch(
      path,
      {},
      async (type, obj) => {
        if (type !== 'ADDED') return;

        const name = obj?.metadata?.name;
        if (!name || seen.has(name)) return;
        seen.add(name);

        try {
          await coreApi.createNamespace({
            metadata: {
              name,
              labels: {
                'kubernetes.io/metadata.name': name,
                'opendatahub.io/dashboard': 'true',
              },
            },
          });
        } catch (e) {
          if (e?.response?.statusCode !== 409) {
            console.error(`[pr-ctrl] Failed to create namespace ${name}:`, e?.response?.body?.message || e.message);
          }
        }

        try {
          await customApi.createClusterCustomObject(
            'project.openshift.io',
            'v1',
            'projects',
            {
              apiVersion: 'project.openshift.io/v1',
              kind: 'Project',
              metadata: {
                name,
                labels: {
                  'kubernetes.io/metadata.name': name,
                  'opendatahub.io/dashboard': 'true',
                },
              },
              status: {
                phase: 'Active',
              },
            },
          );
        } catch (e) {
          if (e?.response?.statusCode !== 409) {
            console.error(`[pr-ctrl] Failed to create project ${name}:`, e?.response?.body?.message || e.message);
          }
        }

        console.log(`[pr-ctrl] Created namespace + project: ${name}`);
      },
      (err) => {
        if (err) {
          console.error('[pr-ctrl] Watch error, restarting in 1s:', err.message);
        }
        setTimeout(startWatch, 1000);
      },
    )
    .then((req) => {
      process.on('SIGTERM', () => req.destroy());
      process.on('SIGINT', () => req.destroy());
    });
}

console.log('[pr-ctrl] Watching for ProjectRequest resources...');
startWatch();
