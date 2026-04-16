import { SortableData } from '#~/components/table';
import { WidgetKind } from '#~/k8sTypes';

export const widgetColumns: SortableData<WidgetKind>[] = [
  {
    field: 'name',
    label: 'Name',
    width: 25,
    sortable: (a, b) => a.spec.displayName.localeCompare(b.spec.displayName),
  },
  {
    field: 'category',
    label: 'Category',
    width: 15,
    sortable: (a, b) => a.spec.category.localeCompare(b.spec.category),
  },
  {
    field: 'provider',
    label: 'Provider',
    width: 15,
    sortable: (a, b) => a.spec.provider.localeCompare(b.spec.provider),
  },
  {
    field: 'version',
    label: 'Version',
    width: 10,
    sortable: false,
  },
  {
    field: 'status',
    label: 'Status',
    width: 15,
    sortable: (a, b) => (a.status?.phase ?? '').localeCompare(b.status?.phase ?? ''),
  },
  {
    field: 'enabled',
    label: 'Enabled',
    width: 10,
    sortable: false,
  },
  {
    field: 'kebab',
    label: '',
    width: 10,
    sortable: false,
  },
];

export enum WidgetDetailsTab {
  DETAILS = 'details',
  CONFIGURATION = 'configuration',
  YAML = 'yaml',
}

export const CATEGORY_LABELS: Record<string, string> = {
  visualization: 'Visualization',
  'data-processing': 'Data Processing',
  monitoring: 'Monitoring',
  integration: 'Integration',
};
