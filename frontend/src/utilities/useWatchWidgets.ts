import { WidgetKind } from '#~/k8sTypes';
import { CustomWatchK8sResult } from '#~/types';
import { groupVersionKind, WidgetModel } from '#~/api';
import useK8sWatchResourceList from './useK8sWatchResourceList';

export const useWatchWidgets = (namespace?: string): CustomWatchK8sResult<WidgetKind[]> =>
  useK8sWatchResourceList(
    namespace
      ? {
          isList: true,
          groupVersionKind: groupVersionKind(WidgetModel),
          namespace,
        }
      : null,
    WidgetModel,
  );
