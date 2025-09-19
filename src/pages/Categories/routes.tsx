import { lazy } from 'react';
import { ROUTES } from '@/shared/utils/routes';

const Categories = lazy(() => import('@/pages/Categories'));

export const CategoriesRoutes = [
  {
    path: ROUTES.categories,
    element: <Categories />,
    auth: true,
  },
];
