import { AuthRoutes } from './Auth';

import { AdminRoutes } from './Admin';
import { FAQRoutes } from './FAQ';
import { StaticPagesRoutes } from './StaticPages';
import { UserRoutes } from './User';
import { AddOnsRoutes } from './Course/AddOns';
import { SchedulesRoutes } from './Course/Schedules';
import { HotelsRoutes } from './Hotels/routes';
import { AllBookingRoutes } from './AllBooking/routes';
import { CategoriesRoutes } from './Categories/routes';
import { LocationRoutes } from './Locations/routes';

export {
  AuthRoutes,

  AdminRoutes,
  FAQRoutes,
  StaticPagesRoutes,
  UserRoutes,
  AddOnsRoutes,
  SchedulesRoutes,
  HotelsRoutes,
  AllBookingRoutes,
  CategoriesRoutes,
  LocationRoutes,
}

import { CourseManagement, AddCourse } from './Course';
import Booking from './Booking';

export const CourseRoutes = [
  { path: '/courses', element: <CourseManagement /> },
  { path: '/courses/add', element: <AddCourse /> },
  { path: '/courses/add/:id', element: <AddCourse /> },
];

export const BookingRoutes = [
  { path: '/bookings', element: <Booking /> },
];
