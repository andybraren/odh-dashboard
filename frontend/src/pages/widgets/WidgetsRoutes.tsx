import * as React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import WidgetsList from './WidgetsList';
import WidgetDetails from './WidgetDetails';

const WidgetsRoutes: React.FC = () => (
  <Routes>
    <Route path="/" element={<WidgetsList />} />
    <Route path="/:widgetName" element={<WidgetDetails />} />
    <Route path="*" element={<Navigate to="." />} />
  </Routes>
);

export default WidgetsRoutes;
