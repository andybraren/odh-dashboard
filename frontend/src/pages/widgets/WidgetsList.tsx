import * as React from 'react';
import ApplicationsPage from '#~/pages/ApplicationsPage';
import WidgetsTable from './WidgetsTable';
import { mockWidgets } from './mockWidgets';

const WidgetsList: React.FC = () => {
  const widgets = mockWidgets;

  return (
    <ApplicationsPage
      title="Widgets"
      description="Browse and manage widget custom resources deployed in your cluster."
      loaded
      empty={widgets.length === 0}
      loadError={undefined}
      errorMessage="Unable to load widgets."
      provideChildrenPadding
    >
      <WidgetsTable widgets={widgets} />
    </ApplicationsPage>
  );
};

export default WidgetsList;
