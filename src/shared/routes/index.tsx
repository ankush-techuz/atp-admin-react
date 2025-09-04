import { AuthRoutes } from '@/pages';
import { AdminRoutes, FAQRoutes, StaticPagesRoutes, UserRoutes, CourseRoutes, BookingRoutes, AddOnsRoutes, SchedulesRoutes, HotelsRoutes } from '@/pages';

export const PUBLIC_ROUTES = [
  ...AuthRoutes,
];

export const PRIVATE_ROUTES = [
  ...AdminRoutes,
  ...FAQRoutes,
  ...StaticPagesRoutes,
  ...UserRoutes,
  ...CourseRoutes,
  ...BookingRoutes,
  ...AddOnsRoutes,
  ...SchedulesRoutes,
  ...HotelsRoutes,
];
