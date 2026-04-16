import * as React from 'react';
import ApplicationsPage from '#~/pages/ApplicationsPage';
import { useDashboardNamespace } from '#~/redux/selectors';
import { useWatchWidgets } from '#~/utilities/useWatchWidgets';
import WidgetsTable from './WidgetsTable';

const WidgetsList: React.FC = () => {
  const { dashboardNamespace } = useDashboardNamespace();
  const [widgets, loaded, loadError] = useWatchWidgets(dashboardNamespace);

  return (
    <ApplicationsPage
      title="Widgets"
      description="Browse and manage widget custom resources deployed in your cluster."
      loaded={loaded}
      empty={widgets.length === 0}
      loadError={loadError}
      errorMessage="Unable to load widgets."
      provideChildrenPadding
    >
      <WidgetsTable widgets={widgets} />
    </ApplicationsPage>
  );
};

export default WidgetsList;
