"use client";

import { useEffect, useState, useCallback } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { PlusCircledIcon } from "@radix-ui/react-icons";
import { MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { httpServices } from "@/shared/services/http.service";
import {
  COURSE_SCHEDULE_LIST_URL,
  COURSE_SCHEDULE_CREATE_URL,
  DELETE_URL,
  COURSE_LOCATION_URL,
  COURSE_GET_BY_ID_URL,
} from "@/shared/services/reqUrl.service";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format, startOfToday, startOfDay, isBefore, isAfter, addDays } from "date-fns";
import { CalendarIcon, ChevronLeft } from "lucide-react";
import { cn } from "@/shared/utils/tailwind";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

interface PaginationDetails {
  page: number;
  perPage: number;
  total: number;
  prev: number | null;
  next: number | null;
}

interface ApiResponse<T> {
  result: T;
  pagination: PaginationDetails;
}

interface Schedule {
  id?: number;
  course_id: number;
  location_id: number;
  available_slots: string;
  filled_slot?: number;
  start_date: string;
  end_date: string;
  booking_end_date: string;
  location: {
    // Changed to required as per API response
    id: number;
    name: string;
  };
  course: {
    // Changed to required as per API response
    id: number;
    title: string;
    cover_image: string;
    content: string;
    duration: string;
    total_amount: number;
    deposit_amount: number;
    type: {
      name: string;
    };
    category: {
      name: string;
    };
  };
  status: string; // Added status field
}

interface Location {
  id: number;
  name: string;
}

interface CourseType {
  // Assuming this is the structure for fetching course details
  id: number;
  name: string;
}
interface CourseData {
  id: number;
  title: string;
  course_type: number;
  cover_image: string;
  category_id: number;
  content: string | null; // Changed to allow null
  about_course: string | null; // New field
  course_features: string | null; // New field
  duration: string;
  total_amount: number;
  deposit_amount: number;
}

const scheduleFormSchema = z
  .object({
    location_id: z.string().min(1, "Location is required"),
    // available_slots: z.preprocess((val) => Number(val), z.number().min(1, "Available Slots must be at least 1")),
    available_slots: z
      .string()
      .min(1, { message: "Available Slots is required" })
      .max(4, { message: "Available Slots must be at most 4 digit" })
      .regex(/^\d+$/, { message: "Enter only numbers for Available Slots" }),
    start_date: z.string().min(1, "Start Date is required"),
    end_date: z.string().min(1, "End Date is required"),
    booking_end_date: z.string().min(1, "Booking End Date is required"),
  })
  .refine(
    (data) => {
      const startDate = new Date(data.start_date);
      const endDate = new Date(data.end_date);

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return true; // Let min(1) handle empty string errors, or other date parsing errors
      }
      // End Date must be strictly after Start Date
      return endDate.getTime() > startDate.getTime();
    },
    {
      message: "End Date must be after Start Date",
      path: ["end_date"],
    }
  )
  .refine(
    (data) => {
      const startDate = new Date(data.start_date);
      const bookingEndDate = new Date(data.booking_end_date);

      if (isNaN(startDate.getTime()) || isNaN(bookingEndDate.getTime())) {
        return true; // Let min(1) handle empty string errors, or other date parsing errors
      }
      // Booking End Date must be strictly before Start Date
      return bookingEndDate.getTime() < startDate.getTime();
    },
    {
      message: "Booking End Date must be before Start Date",
      path: ["booking_end_date"],
    }
  );

type ScheduleFormData = z.infer<typeof scheduleFormSchema>;

const Schedules = () => {
  const { toast } = useToast();
  const { course_id } = useParams<{ course_id: string }>();
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [courseName, setCourseName] = useState<string>(""); // New state for course name
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentSchedule, setCurrentSchedule] = useState<Schedule | null>(null);
  const [isStartDatePickerOpen, setIsStartDatePickerOpen] = useState(false);
  const [isEndDatePickerOpen, setIsEndDatePickerOpen] = useState(false);
  const [isBookingEndDatePickerOpen, setIsBookingEndDatePickerOpen] =
    useState(false);

  const scheduleForm = useForm<ScheduleFormData>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: {
      location_id: "",
      available_slots: "",
      start_date: "",
      end_date: "",
      booking_end_date: "",
    },
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSchedulesCount, setTotalSchedulesCount] = useState(0); // New state for total count
  const itemsPerPage = 10;
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [scheduleToDelete, setScheduleToDelete] = useState<number | null>(null);

  const fetchSchedules = useCallback(
    async (page: number) => {
      try {
        const response = await httpServices.getData<ApiResponse<Schedule[]>>(
          `${COURSE_SCHEDULE_LIST_URL}?type=${course_id}&page=${page}&perPage=${itemsPerPage}`
        );
        setSchedules(response.result || []);
        setTotalPages(Math.ceil(response.pagination.total / itemsPerPage));
        setTotalSchedulesCount(response.pagination.total);
        console.info(response, schedules);
      } catch (error) {
        console.error("Error fetching schedules:", error);
        toast({
          title: "Error",
          description: "Failed to fetch schedules.",
          variant: "destructive",
        });
      }
    },
    [course_id, itemsPerPage, toast]
  );

  const fetchLocations = useCallback(async () => {
    try {
      const response = await httpServices.getData<Location[]>(
        COURSE_LOCATION_URL
      );
      setLocations(response);
      console.info(response);
    } catch (error) {
      console.error("Error fetching locations:", error);
      toast({
        title: "Error",
        description: "Failed to fetch locations.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const fetchCourseName = useCallback(async () => {
    try {
      const course: CourseData = await httpServices.getData(
        `${COURSE_GET_BY_ID_URL}?id=${course_id}`
      );
      if (course) {
        setCourseName(course.title);
      } else {
        setCourseName("Unknown Course");
      }
    } catch (error) {
      console.error("Error fetching course name:", error);
      setCourseName("Error fetching course name");
    }
  }, [course_id]);

  useEffect(() => {
    if (course_id) {
      fetchSchedules(currentPage);
      fetchLocations();
      fetchCourseName(); // Fetch course name when component mounts or course_id changes
    }
  }, [currentPage, course_id, fetchSchedules, fetchLocations, fetchCourseName]);

  const handleAddSchedule = () => {
    setCurrentSchedule(null);
    scheduleForm.reset({
      location_id: "",
      available_slots: "",
      start_date: "",
      end_date: "",
      booking_end_date: "",
    });
    setIsDialogOpen(true);
  };

  const handleEditSchedule = (schedule: Schedule) => {
    setCurrentSchedule(schedule);

    const normalizeDate = (dateStr: string) => {
      if (!dateStr) return "";
      const parsed = new Date(dateStr);
      if (isNaN(parsed.getTime())) return "";
      return format(parsed, "yyyy-MM-dd"); // keep consistent with add flow
    };

    scheduleForm.reset({
      location_id: schedule.location_id.toString(),
      available_slots: String(schedule.available_slots ?? ""),
      start_date: normalizeDate(schedule.start_date),
      end_date: normalizeDate(schedule.end_date),
      booking_end_date: normalizeDate(schedule.booking_end_date),
    });
    setIsDialogOpen(true);
  };

  const handleDeleteSchedule = (id: number) => {
    setScheduleToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteSchedule = async () => {
    if (scheduleToDelete === null) return;
    try {
      await httpServices.deleteData(
        `${DELETE_URL}`, {
          type: 'schedule',
          id: scheduleToDelete
        }
      );
      toast({
        title: "Success",
        description: "Schedule deleted successfully.",
        variant: 'success',
      });
      setCurrentPage(1);
      fetchSchedules(currentPage);
    } catch (error) {
      console.error("Error deleting schedule:", error);
      toast({
        title: "Error",
        description: "Failed to delete schedule.",
        variant: "destructive",
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setScheduleToDelete(null);
    }
  };

  const onSubmit = async (values: ScheduleFormData) => {
    try {
      const updateFormData = {
        available_slots: values.available_slots,
        booking_end_date: format(
          new Date(values.booking_end_date),
          "yyyy-MM-dd HH:mm:ss"
        ),
        end_date: format(new Date(values.end_date), "yyyy-MM-dd HH:mm:ss"),
        start_date: format(new Date(values.start_date), "yyyy-MM-dd HH:mm:ss"),
        location_id: Number.parseInt(values.location_id),
        course_id: Number(course_id),
      };
      if (currentSchedule) {
        const formData = {
          ...updateFormData,
          id: currentSchedule.id,
        };
        await httpServices.postData(`${COURSE_SCHEDULE_CREATE_URL}`, formData);
        toast({
          title: "Success",
          description: "Schedule updated successfully.",
          variant: 'success',
        });
      } else {
        await httpServices.postData(COURSE_SCHEDULE_CREATE_URL, updateFormData);
        toast({
          title: "Success",
          description: "Schedule created successfully.",
          variant: 'success',
        });
      }
      setIsDialogOpen(false);
      fetchSchedules(currentPage);
    } catch (error) {
      console.error("Error saving schedule:", error);
      toast({
        title: "Error",
        description: "Failed to save schedule.",
        variant: "destructive",
      });
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const today = startOfToday();
  const minStartDate = addDays(today, 7); // Dates must be at least 7 days from today
  const startDateStr = scheduleForm.watch("start_date");
  const endDateStr = scheduleForm.watch("end_date");
  const bookingEndDateStr = scheduleForm.watch("booking_end_date");

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Link to="/courses">
            <Button
              variant="ghost"
              size="icon"
              className="text-gray-700 hover:bg-gray-100"
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">
            Schedules for Course: {courseName}
          </h1>
        </div>
        <Button onClick={handleAddSchedule}>
          <PlusCircledIcon className="mr-2 h-4 w-4" /> Add New
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Location</TableHead>
              <TableHead>Available Slots</TableHead>
              <TableHead>Booked Slots</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>End Date</TableHead>
              <TableHead>Booking End Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {schedules.length > 0 ? (
              schedules.map((schedule) => (
                <TableRow key={schedule.id}>
                  <TableCell>{schedule.location.name}</TableCell>
                  <TableCell>{schedule.available_slots}</TableCell>
                  <TableCell>{schedule.filled_slot}</TableCell>
                  <TableCell>
                    {schedule.start_date
                      ? format(new Date(schedule.start_date), "MM/dd/yyyy")
                      : ""}
                  </TableCell>
                  <TableCell>
                    {schedule.end_date
                      ? format(new Date(schedule.end_date), "MM/dd/yyyy")
                      : ""}
                  </TableCell>
                  <TableCell>
                    {schedule.booking_end_date
                      ? format(
                          new Date(schedule.booking_end_date),
                          "MM/dd/yyyy"
                        )
                      : ""}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-gray-100">
                          <MoreHorizontal className="h-4 w-4 text-gray-500" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-white border-gray-200">
                        {schedule.filled_slot === 0 && (
                          <DropdownMenuItem onClick={() => handleEditSchedule(schedule)} className="hover:bg-gray-50 text-gray-700 cursor-pointer">
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => handleDeleteSchedule(schedule.id!)} className="hover:bg-red-50 text-red-600 focus:text-red-600 cursor-pointer">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No schedules found for this course type.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalSchedulesCount > 0 && (
        <div className="border-t border-gray-100 px-6 py-4 bg-gray-50/30">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600 font-light">
              Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
              {Math.min(currentPage * itemsPerPage, totalSchedulesCount)} of{" "}
              {totalSchedulesCount} schedules
            </p>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => handlePageChange(currentPage - 1)}
                    className={
                      currentPage === 1
                        ? "pointer-events-none opacity-50"
                        : "hover:bg-gray-100 text-gray-700 cursor-pointer"
                    }
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => {
                  const pageNumber = i + 1;
                  return (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink
                        onClick={() => handlePageChange(pageNumber)}
                        isActive={currentPage === pageNumber}
                        className={
                          currentPage === pageNumber
                            ? "bg-blue-600 text-white hover:bg-blue-700"
                            : "hover:bg-gray-100 text-gray-700 cursor-pointer"
                        }
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => handlePageChange(currentPage + 1)}
                    className={
                      currentPage === totalPages
                        ? "pointer-events-none opacity-50"
                        : "hover:bg-gray-100 text-gray-700 cursor-pointer"
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {currentSchedule ? "Edit Schedule" : "Add New Schedule"}
            </DialogTitle>
            <DialogDescription>
              {currentSchedule
                ? "Edit the details of the schedule."
                : "Fill in the details for the new schedule."}
            </DialogDescription>
          </DialogHeader>
          <Form {...scheduleForm}>
            <form
              onSubmit={scheduleForm.handleSubmit(onSubmit)}
              className="grid gap-4 py-4"
            >
              <FormField
                control={scheduleForm.control}
                name="location_id"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="location_id"
                      className="text-right text-gray-900"
                    >
                      Location
                    </FormLabel>
                    <div className="col-span-3">
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a location" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {locations.map((location) => (
                            <SelectItem
                              key={location.id}
                              value={location.id.toString()}
                            >
                              {location.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={scheduleForm.control}
                name="available_slots"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="available_slots"
                      className="text-right text-gray-900"
                    >
                      Available Slots
                    </FormLabel>
                    <div className="col-span-3">
                      <FormControl>
                        <Input
                          id="available_slots"
                          type="number"
                          placeholder="Enter available slots"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={scheduleForm.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="start_date"
                      className="text-right text-gray-900"
                    >
                      Start Date
                    </FormLabel>
                    <div className="col-span-3">
                      <Popover
                        open={isStartDatePickerOpen}
                        onOpenChange={setIsStartDatePickerOpen}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {field.value ? (
                                format(new Date(field.value), "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={
                              field.value ? new Date(field.value) : undefined
                            }
                            onSelect={(date) => {
                              if (date) {
                                const d = startOfDay(date);
                                // Clear End Date if it is not strictly after new Start Date
                                if (endDateStr) {
                                  const e = startOfDay(new Date(endDateStr));
                                  if (!isAfter(e, d)) {
                                    scheduleForm.setValue("end_date", "");
                                  }
                                }
                                // Clear Booking End if it is not strictly before new Start Date
                                if (bookingEndDateStr) {
                                  const b = startOfDay(
                                    new Date(bookingEndDateStr)
                                  );
                                  if (!isBefore(b, d)) {
                                    scheduleForm.setValue(
                                      "booking_end_date",
                                      ""
                                    );
                                  }
                                }
                                field.onChange(format(d, "yyyy-MM-dd"));
                              } else {
                                field.onChange("");
                              }
                              setIsStartDatePickerOpen(false);
                            }}
                            disabled={(date) => {
                              const d = startOfDay(date);
                              const selected = startDateStr
                                ? startOfDay(new Date(startDateStr))
                                : null;

                              if (
                                selected &&
                                d.getTime() === selected.getTime()
                                )
                                return false; // allow current value

                              if (isBefore(d, minStartDate)) return true; // disallow dates before 7 days from today
                              // if (endDateStr) {
                              //   const e = startOfDay(new Date(endDateStr));
                              //   if (!isBefore(d, e)) return true;
                              // }
                              return false;
                            }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={scheduleForm.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="end_date"
                      className="text-right text-gray-900"
                    >
                      End Date
                    </FormLabel>
                    <div className="col-span-3">
                      <Popover
                        open={isEndDatePickerOpen}
                        onOpenChange={setIsEndDatePickerOpen}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {field.value ? (
                                format(new Date(field.value), "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={
                              field.value ? new Date(field.value) : undefined
                            }
                            onSelect={(date) => {
                              field.onChange(
                                date
                                  ? format(startOfDay(date), "yyyy-MM-dd")
                                  : ""
                              );
                              setIsEndDatePickerOpen(false);
                            }}
                            disabled={(date) => {
                              const d = startOfDay(date);
                              const selected = endDateStr
                                ? startOfDay(new Date(endDateStr))
                                : null;

                              if (
                                selected &&
                                d.getTime() === selected.getTime()
                              )
                                return false; // allow current value

                              if (isBefore(d, today)) return true;
                              if (startDateStr) {
                                const s = startOfDay(new Date(startDateStr));
                                if (!isAfter(d, s)) return true;
                              }
                              return false;
                            }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={scheduleForm.control}
                name="booking_end_date"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="booking_end_date"
                      className="text-right text-gray-900"
                    >
                      Booking End Date
                    </FormLabel>
                    <div className="col-span-3">
                      <Popover
                        open={isBookingEndDatePickerOpen}
                        onOpenChange={setIsBookingEndDatePickerOpen}
                      >
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {field.value ? (
                                format(new Date(field.value), "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={
                              field.value ? new Date(field.value) : undefined
                            }
                            onSelect={(date) => {
                              field.onChange(
                                date
                                  ? format(startOfDay(date), "yyyy-MM-dd")
                                  : ""
                              );
                              setIsBookingEndDatePickerOpen(false);
                            }}
                            disabled={(date) => {
                              const d = startOfDay(date);
                              const selected = bookingEndDateStr
                                ? startOfDay(new Date(bookingEndDateStr))
                                : null;

                              if (
                                selected &&
                                d.getTime() === selected.getTime()
                              )
                                return false; // allow current value

                              if (isBefore(d, today)) return true;
                              if (startDateStr) {
                                const s = startOfDay(new Date(startDateStr));
                                if (!isBefore(d, s)) return true;
                              }
                              return false;
                            }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="submit">Save changes</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this
              schedule.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSchedule}>
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Schedules;
