import { AuthRoutes } from '@/pages';
import { AdminRoutes, FAQRoutes, StaticPagesRoutes, UserRoutes } from '@/pages';

export const PUBLIC_ROUTES = [
  ...AuthRoutes,
];

export const PRIVATE_ROUTES = [
  ...AdminRoutes,
  ...FAQRoutes,
  ...StaticPagesRoutes,
  ...UserRoutes,
];
