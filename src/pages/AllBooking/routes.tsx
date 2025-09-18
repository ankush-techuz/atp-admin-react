import {
    FileText,
  } from "lucide-react";
  import AllBooking from ".";
  
  export const AllBookingRoutes = [
    {
      path: "all-booking",
      element: <AllBooking />,
      name: "All Booking",
      icon: <FileText className="w-5 h-5" />,
    },
  ];
