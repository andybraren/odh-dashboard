import { k8sGetResource, k8sListResource } from '@openshift/dynamic-plugin-sdk-utils';
import { WidgetKind } from '#~/k8sTypes';
import { WidgetModel } from '#~/api/models';

export const listWidgets = async (namespace: string): Promise<WidgetKind[]> =>
  k8sListResource<WidgetKind>({
    model: WidgetModel,
    queryOptions: {
      ns: namespace,
    },
  }).then((listResource) => listResource.items);

export const getWidget = (name: string, namespace: string): Promise<WidgetKind> =>
  k8sGetResource<WidgetKind>({
    model: WidgetModel,
    queryOptions: { name, ns: namespace },
  });
