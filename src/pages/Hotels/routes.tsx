import { lazy } from 'react';

const Hotels = lazy(() => import('./index'));

export const HotelsRoutes = [
    { path: '/course/hotels', element: <Hotels /> },
  ];