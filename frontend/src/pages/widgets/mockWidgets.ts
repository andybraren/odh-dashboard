import { WidgetKind } from '#~/k8sTypes';

export const mockWidgets: WidgetKind[] = [
  {
    apiVersion: 'dashboard.example.io/v1alpha1',
    kind: 'Widget',
    metadata: {
      name: 'metrics-dashboard',
      namespace: 'odh-dashboard',
      labels: { 'opendatahub.io/dashboard': 'true' },
      annotations: {
        'openshift.io/display-name': 'Metrics Dashboard',
        'openshift.io/description':
          'Real-time metrics visualization for model performance and system health',
        'opendatahub.io/modified-date': '2026-04-10T14:30:00Z',
      },
      creationTimestamp: '2026-03-15T09:00:00Z',
    },
    spec: {
      displayName: 'Metrics Dashboard',
      description:
        'Real-time metrics visualization for model performance and system health. Supports custom Prometheus queries and Grafana-compatible panels.',
      category: 'visualization',
      version: '2.1.0',
      provider: 'OpenDataHub',
      icon: 'ChartAreaIcon',
      enabled: true,
      config: {
        refreshInterval: 30,
        maxRetries: 3,
        timeout: '10s',
        endpoint: 'https://prometheus.example.com/api/v1',
        format: 'json',
      },
      tags: ['metrics', 'monitoring', 'prometheus', 'visualization'],
    },
    status: {
      phase: 'Ready',
      message: 'All systems operational',
      lastUpdated: '2026-04-16T08:00:00Z',
    },
  },
  {
    apiVersion: 'dashboard.example.io/v1alpha1',
    kind: 'Widget',
    metadata: {
      name: 'data-transformer',
      namespace: 'odh-dashboard',
      labels: { 'opendatahub.io/dashboard': 'true' },
      annotations: {
        'openshift.io/display-name': 'Data Transformer',
        'openshift.io/description': 'ETL pipeline widget for transforming datasets between formats',
        'opendatahub.io/modified-date': '2026-04-12T10:15:00Z',
      },
      creationTimestamp: '2026-02-20T11:30:00Z',
    },
    spec: {
      displayName: 'Data Transformer',
      description:
        'ETL pipeline widget for transforming datasets between formats. Supports batch and streaming modes with configurable parallelism.',
      category: 'data-processing',
      version: '1.4.2',
      provider: 'Red Hat',
      icon: 'CubesIcon',
      enabled: true,
      config: {
        refreshInterval: 60,
        maxRetries: 5,
        timeout: '30s',
        endpoint: 'https://data-pipeline.example.com/api',
        format: 'parquet',
      },
      tags: ['etl', 'data-processing', 'pipeline', 'transformation'],
    },
    status: {
      phase: 'Ready',
      message: 'Pipeline healthy, 3 active jobs',
      lastUpdated: '2026-04-16T07:45:00Z',
    },
  },
  {
    apiVersion: 'dashboard.example.io/v1alpha1',
    kind: 'Widget',
    metadata: {
      name: 'alert-manager',
      namespace: 'odh-dashboard',
      labels: { 'opendatahub.io/dashboard': 'true' },
      annotations: {
        'openshift.io/display-name': 'Alert Manager',
        'openshift.io/description': 'Configurable alerting and notification system',
        'opendatahub.io/modified-date': '2026-04-08T16:45:00Z',
      },
      creationTimestamp: '2026-01-10T14:00:00Z',
    },
    spec: {
      displayName: 'Alert Manager',
      description:
        'Configurable alerting and notification system for monitoring resource usage, model drift, and pipeline failures. Supports Slack, email, and PagerDuty integrations.',
      category: 'monitoring',
      version: '3.0.1',
      provider: 'OpenDataHub',
      icon: 'BellIcon',
      enabled: true,
      config: {
        refreshInterval: 15,
        maxRetries: 10,
        timeout: '5s',
        endpoint: 'https://alertmanager.example.com/api/v2',
        format: 'json',
      },
      tags: ['alerts', 'monitoring', 'notifications', 'observability'],
    },
    status: {
      phase: 'Ready',
      message: '2 active alerts, 15 resolved in last 24h',
      lastUpdated: '2026-04-16T08:15:00Z',
    },
  },
  {
    apiVersion: 'dashboard.example.io/v1alpha1',
    kind: 'Widget',
    metadata: {
      name: 's3-connector',
      namespace: 'odh-dashboard',
      labels: { 'opendatahub.io/dashboard': 'true' },
      annotations: {
        'openshift.io/display-name': 'S3 Connector',
        'openshift.io/description': 'Object storage integration for S3-compatible endpoints',
        'opendatahub.io/modified-date': '2026-04-14T09:20:00Z',
      },
      creationTimestamp: '2026-03-01T08:00:00Z',
    },
    spec: {
      displayName: 'S3 Connector',
      description:
        'Object storage integration for S3-compatible endpoints. Provides browse, upload, and download capabilities with server-side encryption support.',
      category: 'integration',
      version: '1.2.0',
      provider: 'AWS',
      icon: 'DatabaseIcon',
      enabled: false,
      config: {
        refreshInterval: 120,
        maxRetries: 3,
        timeout: '60s',
        endpoint: 'https://s3.us-east-1.amazonaws.com',
        format: 'csv',
      },
      tags: ['storage', 's3', 'integration', 'data'],
    },
    status: {
      phase: 'Pending',
      message: 'Waiting for credentials configuration',
      lastUpdated: '2026-04-15T22:00:00Z',
    },
  },
  {
    apiVersion: 'dashboard.example.io/v1alpha1',
    kind: 'Widget',
    metadata: {
      name: 'inference-logger',
      namespace: 'odh-dashboard',
      labels: { 'opendatahub.io/dashboard': 'true' },
      annotations: {
        'openshift.io/display-name': 'Inference Logger',
        'openshift.io/description':
          'Captures and stores inference request/response logs for auditing',
        'opendatahub.io/modified-date': '2026-04-05T12:00:00Z',
      },
      creationTimestamp: '2026-02-01T10:00:00Z',
    },
    spec: {
      displayName: 'Inference Logger',
      description:
        'Captures and stores inference request/response logs for auditing and debugging. Supports sampling, PII redaction, and compliance-ready export.',
      category: 'monitoring',
      version: '1.0.3',
      provider: 'Red Hat',
      icon: 'OutlinedFileAltIcon',
      enabled: true,
      config: {
        refreshInterval: 10,
        maxRetries: 2,
        timeout: '15s',
        endpoint: 'https://logging.example.com/api/v1/ingest',
        format: 'json',
      },
      tags: ['logging', 'inference', 'auditing', 'compliance'],
    },
    status: {
      phase: 'Degraded',
      message: 'High latency detected on log ingestion endpoint',
      lastUpdated: '2026-04-16T06:30:00Z',
    },
  },
];
