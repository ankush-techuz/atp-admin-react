import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { PlusCircledIcon, Pencil1Icon, TrashIcon } from '@radix-ui/react-icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { httpServices } from '@/shared/services/http.service';
import { COURSE_SCHEDULE_LIST_URL, COURSE_SCHEDULE_CREATE_URL, COURSE_SCHEDULE_DELETE_URL, COURSE_LOCATION_URL, COURSE_TYPE_URL, COURSE_GET_BY_ID_URL } from '@/shared/services/reqUrl.service';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, ChevronLeft } from 'lucide-react';
import { cn } from '@/shared/utils/tailwind';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { APP_ROUTES } from '@/shared/utils/enums';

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
  available_slots: number;
  filled_slot?: number;
  start_date: string;
  end_date: string;
  booking_end_date: string;
  location: { // Changed to required as per API response
    id: number;
    name: string;
  };
  course: { // Changed to required as per API response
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

interface CourseType { // Assuming this is the structure for fetching course details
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

const Schedules = () => {
  const { toast } = useToast();
  const { course_id } = useParams<{ course_id: string }>();
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [courseName, setCourseName] = useState<string>(''); // New state for course name
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentSchedule, setCurrentSchedule] = useState<Schedule | null>(null);
  const [form, setForm] = useState<Schedule>({
    course_id: Number(course_id),
    location_id: 0,
    available_slots: 0,
    start_date: '',
    end_date: '',
    booking_end_date: '',
    location: { id: 0, name: '' }, // Initialize location
    course: { // Initialize course
      id: Number(course_id),
      title: '', // Will be updated by fetchCourseName
      cover_image: '',
      content: '',
      duration: '',
      total_amount: 0,
      deposit_amount: 0,
      type: { name: '' },
      category: { name: '' },
    },
    status: 'open', // Initialize status
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSchedulesCount, setTotalSchedulesCount] = useState(0); // New state for total count
  const itemsPerPage = 10;
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [scheduleToDelete, setScheduleToDelete] = useState<number | null>(null);

  const fetchSchedules = useCallback(async (page: number) => {
    try {
      const response = await httpServices.getData<ApiResponse<Schedule[]>>(`${COURSE_SCHEDULE_LIST_URL}?type=${course_id}&page=${page}&perPage=${itemsPerPage}`);
      setSchedules(response.result || []);
      setTotalPages(Math.ceil(response.pagination.total / itemsPerPage));
      setTotalSchedulesCount(response.pagination.total);
      console.info(response, schedules);
    } catch (error) {
      console.error('Error fetching schedules:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch schedules.',
        variant: 'destructive',
      });
    }
  }, [course_id, itemsPerPage, toast]);

  const fetchLocations = useCallback(async () => {
    try {
      const response = await httpServices.getData<Location[]>(COURSE_LOCATION_URL);
      setLocations(response);
    } catch (error) {
      console.error('Error fetching locations:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch locations.',
        variant: 'destructive',
      });
    }
  }, [toast]);

  const fetchCourseName = useCallback(async () => {
    try {
      const course: CourseData = await httpServices.getData(`${COURSE_GET_BY_ID_URL}?id=${course_id}`);
      if (course) {
        setCourseName(course.title);
      } else {
        setCourseName('Unknown Course');
      }
    } catch (error) {
      console.error('Error fetching course name:', error);
      setCourseName('Error fetching course name');
    }
  }, [course_id]);

  useEffect(() => {
    if (course_id) {
      fetchSchedules(currentPage);
      fetchLocations();
      fetchCourseName(); // Fetch course name when component mounts or course_id changes
    }
  }, [currentPage, course_id, fetchSchedules, fetchLocations, fetchCourseName]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setForm((prevForm) => ({
      ...prevForm,
      [id]: id === 'available_slots' ? parseInt(value) : value,
    }));
  };

  const handleSelectChange = (value: string) => {
    setForm((prevForm) => ({
      ...prevForm,
      location_id: parseInt(value),
    }));
  };

  const handleDateChange = (date: Date | undefined, field: 'start_date' | 'end_date' | 'booking_end_date') => {
    setForm((prevForm) => ({
      ...prevForm,
      [field]: date ? format(date, 'yyyy-MM-dd') : '',
    }));
  };

  const handleAddSchedule = () => {
    setCurrentSchedule(null);
    setForm({
      course_id: Number(course_id),
      location_id: 0,
      available_slots: 0,
      start_date: '',
      end_date: '',
      booking_end_date: '',
      location: { id: 0, name: '' }, // Dummy location
      course: { // Dummy course
        id: Number(course_id),
        title: courseName,
        cover_image: '',
        content: '',
        duration: '',
        total_amount: 0,
        deposit_amount: 0,
        type: { name: '' },
        category: { name: '' },
      },
      status: 'open', // Default status
    });
    setIsDialogOpen(true);
  };

  const handleEditSchedule = (schedule: Schedule) => {
    setCurrentSchedule(schedule);
    setForm({
      course_id: schedule.course_id,
      location_id: schedule.location_id,
      available_slots: schedule.available_slots,
      start_date: schedule.start_date,
      end_date: schedule.end_date,
      booking_end_date: schedule.booking_end_date,
      location: schedule.location,
      course: schedule.course,
      status: schedule.status,
      id: schedule.id,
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
      await httpServices.deleteData(`${COURSE_SCHEDULE_DELETE_URL}/${scheduleToDelete}`);
      toast({
        title: 'Success',
        description: 'Schedule deleted successfully.',
      });
      fetchSchedules(currentPage);
    } catch (error) {
      console.error('Error deleting schedule:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete schedule.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setScheduleToDelete(null);
    }
  };

  const handleSubmit = async () => {
    try {
      const updateFormData = {
        available_slots: form.available_slots,
        booking_end_date: format(new Date(form.booking_end_date), 'yyyy-MM-dd HH:mm:ss'),
        end_date: format(new Date(form.end_date), 'yyyy-MM-dd HH:mm:ss'),
        start_date: format(new Date(form.start_date), 'yyyy-MM-dd HH:mm:ss'),
        location_id: form.location_id,
        course_id: form.course.id,
      };
      if (currentSchedule) {
        const formData = {
          ...updateFormData,
          id: currentSchedule.id
        };
        await httpServices.postData(`${COURSE_SCHEDULE_CREATE_URL}`, formData);
        toast({
          title: 'Success',
          description: 'Schedule updated successfully.',
        });
      } else {
        await httpServices.postData(COURSE_SCHEDULE_CREATE_URL, updateFormData);
        toast({
          title: 'Success',
          description: 'Schedule created successfully.',
        });
      }
      setIsDialogOpen(false);
      fetchSchedules(currentPage);
    } catch (error) {
      console.error('Error saving schedule:', error);
      toast({
        title: 'Error',
        description: 'Failed to save schedule.',
        variant: 'destructive',
      });
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
        <Link to="/courses">
            <Button variant="ghost" size="icon" className="text-gray-700 hover:bg-gray-100">
              <ChevronLeft className="w-6 h-6" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">Schedules for Course: {courseName}</h1>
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
                  <TableCell>{schedule.start_date ? format(new Date(schedule.start_date), 'MM/dd/yyyy') : ''}</TableCell>
                  <TableCell>{schedule.end_date ? format(new Date(schedule.end_date), 'MM/dd/yyyy') : ''}</TableCell>
                  <TableCell>{schedule.booking_end_date ? format(new Date(schedule.booking_end_date), 'MM/dd/yyyy') : ''}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleEditSchedule(schedule)}>
                      <Pencil1Icon className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteSchedule(schedule.id!)}>
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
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
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalSchedulesCount)} of {totalSchedulesCount} schedules
            </p>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious onClick={() => handlePageChange(currentPage - 1)} className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'} />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => {
                  const pageNumber = i + 1;
                  return (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink onClick={() => handlePageChange(pageNumber)} isActive={currentPage === pageNumber} className={currentPage === pageNumber ? 'bg-blue-600 text-white hover:bg-blue-700' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'}>
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}
                <PaginationItem>
                  <PaginationNext onClick={() => handlePageChange(currentPage + 1)} className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{currentSchedule ? 'Edit Schedule' : 'Add New Schedule'}</DialogTitle>
            <DialogDescription>
              {currentSchedule ? 'Edit the details of the schedule.' : 'Fill in the details for the new schedule.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="location_id" className="text-right">
                Location
              </Label>
              <Select onValueChange={handleSelectChange} value={form.location_id.toString()}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="available_slots" className="text-right">
                Available Slots
              </Label>
              <Input
                id="available_slots"
                type="number"
                value={form.available_slots}
                onChange={handleInputChange}
                className="col-span-3"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="start_date" className="text-right">
                Start Date
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={'outline'}
                    className={cn(
                      'col-span-3 justify-start text-left font-normal',
                      !form.start_date && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {form.start_date ? format(new Date(form.start_date), 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={form.start_date ? new Date(form.start_date) : undefined}
                    onSelect={(date) => handleDateChange(date, 'start_date')}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="end_date" className="text-right">
                End Date
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={'outline'}
                    className={cn(
                      'col-span-3 justify-start text-left font-normal',
                      !form.end_date && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {form.end_date ? format(new Date(form.end_date), 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={form.end_date ? new Date(form.end_date) : undefined}
                    onSelect={(date) => handleDateChange(date, 'end_date')}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="booking_end_date" className="text-right">
                Booking End Date
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={'outline'}
                    className={cn(
                      'col-span-3 justify-start text-left font-normal',
                      !form.booking_end_date && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {form.booking_end_date ? format(new Date(form.booking_end_date), 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={form.booking_end_date ? new Date(form.booking_end_date) : undefined}
                    onSelect={(date) => handleDateChange(date, 'booking_end_date')}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" onClick={handleSubmit}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this schedule.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteSchedule}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Schedules;
