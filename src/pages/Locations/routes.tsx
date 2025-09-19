import { lazy } from 'react';

const Locations = lazy(() => import('./index'));

export const LocationRoutes = [
  {
    path: 'locations',
    element: <Locations />,
  },
];
