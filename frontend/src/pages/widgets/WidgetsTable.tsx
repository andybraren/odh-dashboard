import * as React from 'react';
import DashboardEmptyTableView from '#~/concepts/dashboard/DashboardEmptyTableView';
import { Table } from '#~/components/table';
import { WidgetKind } from '#~/k8sTypes';
import { widgetColumns } from './const';
import WidgetsTableRow from './WidgetsTableRow';

type WidgetsTableProps = {
  widgets: WidgetKind[];
};

const WidgetsTable: React.FC<WidgetsTableProps> = ({ widgets }) => (
  <Table
    data-testid="widgets-table"
    id="widgets-table"
    enablePagination
    data={widgets}
    columns={widgetColumns}
    emptyTableView={<DashboardEmptyTableView onClearFilters={() => undefined} />}
    rowRenderer={(widget) => <WidgetsTableRow key={widget.metadata.name} widget={widget} />}
  />
);

export default WidgetsTable;
