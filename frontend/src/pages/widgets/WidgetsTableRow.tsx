import * as React from 'react';
import { Label, Truncate } from '@patternfly/react-core';
import { Td, Tr } from '@patternfly/react-table';
import { Link } from 'react-router-dom';
import { WidgetKind, WidgetStatusPhase } from '#~/k8sTypes';
import { CATEGORY_LABELS } from './const';

type WidgetsTableRowProps = {
  widget: WidgetKind;
};

const statusColorMap: Record<WidgetStatusPhase, 'green' | 'blue' | 'red' | 'orange'> = {
  Ready: 'green',
  Pending: 'blue',
  Error: 'red',
  Degraded: 'orange',
};

const WidgetsTableRow: React.FC<WidgetsTableRowProps> = ({ widget }) => (
  <Tr>
    <Td dataLabel="Name">
      <Link
        to={`/widgets/${widget.metadata.name}`}
        data-testid={`widget-link-${widget.metadata.name}`}
      >
        <Truncate content={widget.spec.displayName} />
      </Link>
      <div>
        <Truncate content={widget.spec.description} />
      </div>
    </Td>
    <Td dataLabel="Category">
      <Label>{CATEGORY_LABELS[widget.spec.category] ?? widget.spec.category}</Label>
    </Td>
    <Td dataLabel="Provider">{widget.spec.provider}</Td>
    <Td dataLabel="Version">{widget.spec.version}</Td>
    <Td dataLabel="Status">
      {widget.status ? (
        <Label color={statusColorMap[widget.status.phase]}>{widget.status.phase}</Label>
      ) : (
        '--'
      )}
    </Td>
    <Td dataLabel="Enabled">{widget.spec.enabled ? 'Enabled' : 'Disabled'}</Td>
    <Td />
  </Tr>
);

export default WidgetsTableRow;
