import * as React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Label,
  LabelGroup,
  PageSection,
  Tab,
  Tabs,
  TabTitleText,
  CodeBlock,
  CodeBlockCode,
  Stack,
  StackItem,
  Flex,
  FlexItem,
} from '@patternfly/react-core';
import { WidgetStatusPhase } from '#~/k8sTypes';
import ApplicationsPage from '#~/pages/ApplicationsPage';
import { useDashboardNamespace } from '#~/redux/selectors';
import { useWatchWidgets } from '#~/utilities/useWatchWidgets';
import { CATEGORY_LABELS, WidgetDetailsTab } from './const';

const statusColorMap: Record<WidgetStatusPhase, 'green' | 'blue' | 'red' | 'orange'> = {
  Ready: 'green',
  Pending: 'blue',
  Error: 'red',
  Degraded: 'orange',
};

const WidgetDetails: React.FC = () => {
  const { widgetName } = useParams<{ widgetName: string }>();
  const navigate = useNavigate();
  const { dashboardNamespace } = useDashboardNamespace();
  const [widgets, loaded, loadError] = useWatchWidgets(dashboardNamespace);
  const [activeTab, setActiveTab] = React.useState<string>(WidgetDetailsTab.DETAILS);

  const widget = React.useMemo(
    () => widgets.find((w) => w.metadata.name === widgetName),
    [widgets, widgetName],
  );

  React.useEffect(() => {
    if (loaded && !loadError && !widget) {
      navigate('/widgets');
    }
  }, [loaded, loadError, widget, navigate]);

  if (!loaded || !widget) {
    return (
      <ApplicationsPage
        title="Widget details"
        loaded={loaded}
        empty={false}
        loadError={loadError}
        errorMessage="Unable to load widget."
      />
    );
  }

  const yamlContent = JSON.stringify(widget, null, 2);

  const breadcrumb = (
    <Breadcrumb>
      <BreadcrumbItem>
        <Link to="/widgets">Widgets</Link>
      </BreadcrumbItem>
      <BreadcrumbItem isActive>{widget.spec.displayName}</BreadcrumbItem>
    </Breadcrumb>
  );

  return (
    <ApplicationsPage
      title={widget.spec.displayName}
      description={widget.spec.description}
      breadcrumb={breadcrumb}
      loaded
      empty={false}
    >
      <PageSection
        hasBodyWrapper={false}
        type="tabs"
        isFilled
        padding={{ default: 'noPadding' }}
        aria-label="widget-details-tabs"
      >
        <Tabs
          activeKey={activeTab}
          onSelect={(_event, tabIndex) => setActiveTab(String(tabIndex))}
          aria-label="Widget detail tabs"
          usePageInsets
        >
          <Tab
            eventKey={WidgetDetailsTab.DETAILS}
            title={<TabTitleText>Details</TabTitleText>}
            data-testid="widget-details-tab"
          />
          <Tab
            eventKey={WidgetDetailsTab.CONFIGURATION}
            title={<TabTitleText>Configuration</TabTitleText>}
            data-testid="widget-configuration-tab"
          />
          <Tab
            eventKey={WidgetDetailsTab.YAML}
            title={<TabTitleText>YAML</TabTitleText>}
            data-testid="widget-yaml-tab"
          />
        </Tabs>
      </PageSection>

      <PageSection isFilled variant="default">
        {activeTab === WidgetDetailsTab.DETAILS && (
          <Stack hasGutter>
            <StackItem>
              <DescriptionList columnModifier={{ lg: '2Col' }}>
                <DescriptionListGroup>
                  <DescriptionListTerm>Name</DescriptionListTerm>
                  <DescriptionListDescription>{widget.spec.displayName}</DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Resource name</DescriptionListTerm>
                  <DescriptionListDescription>{widget.metadata.name}</DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Namespace</DescriptionListTerm>
                  <DescriptionListDescription>
                    {widget.metadata.namespace}
                  </DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Category</DescriptionListTerm>
                  <DescriptionListDescription>
                    <Label>{CATEGORY_LABELS[widget.spec.category] ?? widget.spec.category}</Label>
                  </DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Provider</DescriptionListTerm>
                  <DescriptionListDescription>{widget.spec.provider}</DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Version</DescriptionListTerm>
                  <DescriptionListDescription>{widget.spec.version}</DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Enabled</DescriptionListTerm>
                  <DescriptionListDescription>
                    <Label color={widget.spec.enabled ? 'green' : 'grey'}>
                      {widget.spec.enabled ? 'Enabled' : 'Disabled'}
                    </Label>
                  </DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Status</DescriptionListTerm>
                  <DescriptionListDescription>
                    {widget.status ? (
                      <Flex spaceItems={{ default: 'spaceItemsSm' }}>
                        <FlexItem>
                          <Label color={statusColorMap[widget.status.phase]}>
                            {widget.status.phase}
                          </Label>
                        </FlexItem>
                        <FlexItem>{widget.status.message}</FlexItem>
                      </Flex>
                    ) : (
                      '--'
                    )}
                  </DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Created</DescriptionListTerm>
                  <DescriptionListDescription>
                    {widget.metadata.creationTimestamp ?? '--'}
                  </DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Last updated</DescriptionListTerm>
                  <DescriptionListDescription>
                    {widget.status?.lastUpdated ?? '--'}
                  </DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Description</DescriptionListTerm>
                  <DescriptionListDescription>{widget.spec.description}</DescriptionListDescription>
                </DescriptionListGroup>
                <DescriptionListGroup>
                  <DescriptionListTerm>Tags</DescriptionListTerm>
                  <DescriptionListDescription>
                    <LabelGroup>
                      {widget.spec.tags.map((tag) => (
                        <Label key={tag} variant="outline">
                          {tag}
                        </Label>
                      ))}
                    </LabelGroup>
                  </DescriptionListDescription>
                </DescriptionListGroup>
              </DescriptionList>
            </StackItem>
          </Stack>
        )}

        {activeTab === WidgetDetailsTab.CONFIGURATION && (
          <DescriptionList>
            <DescriptionListGroup>
              <DescriptionListTerm>Endpoint</DescriptionListTerm>
              <DescriptionListDescription>{widget.spec.config.endpoint}</DescriptionListDescription>
            </DescriptionListGroup>
            <DescriptionListGroup>
              <DescriptionListTerm>Refresh interval</DescriptionListTerm>
              <DescriptionListDescription>
                {widget.spec.config.refreshInterval}s
              </DescriptionListDescription>
            </DescriptionListGroup>
            <DescriptionListGroup>
              <DescriptionListTerm>Max retries</DescriptionListTerm>
              <DescriptionListDescription>
                {widget.spec.config.maxRetries}
              </DescriptionListDescription>
            </DescriptionListGroup>
            <DescriptionListGroup>
              <DescriptionListTerm>Timeout</DescriptionListTerm>
              <DescriptionListDescription>{widget.spec.config.timeout}</DescriptionListDescription>
            </DescriptionListGroup>
            <DescriptionListGroup>
              <DescriptionListTerm>Data format</DescriptionListTerm>
              <DescriptionListDescription>
                <Label>{widget.spec.config.format}</Label>
              </DescriptionListDescription>
            </DescriptionListGroup>
          </DescriptionList>
        )}

        {activeTab === WidgetDetailsTab.YAML && (
          <CodeBlock>
            <CodeBlockCode>{yamlContent}</CodeBlockCode>
          </CodeBlock>
        )}
      </PageSection>
    </ApplicationsPage>
  );
};

export default WidgetDetails;
