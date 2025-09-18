import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Input } from "@/components/ui/input";
import { httpServices } from "@/shared/services/http.service";
import * as reqUrl from "@/shared/services/reqUrl.service";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface Booking {
  id?: string;
  addonType: string;
  bookingDate: string;
  courseTimeline: string;
  courseTitle: string;
  email: string;
  location: string;
  paidAmount: number;
  totalAmount: number;
  userName: string;
}

interface Course {
  id: string;
  name?: string;
  title?: string; // Keeping title as optional for now, in case it's still present in raw data
}

interface User {
  id: string;
  name: string;
}

interface FilterData {
  course_id?: number | string;
  user_id?: number | string;
}

const AllBooking = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCourses();
  }, []); // Empty dependency array to run only once on mount

  useEffect(() => {
    fetchBookings();
  }, [currentPage, selectedCourse, selectedUser]);

  useEffect(() => {
    if (userSearch) {
      fetchUsers();
    } else {
      setUsers([]);
    }
  }, [userSearch]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      let url = `${reqUrl.BOOKING_CSV_DATA_URL}?page=${currentPage}&perPage=${itemsPerPage}`;
      if (selectedCourse) {
        url += `&course_id=${selectedCourse}`;
      }
      if (selectedUser) {
        url += `&user_id=${selectedUser}`;
      }
      const response = await httpServices.getData<{
        result: { data: Booking[] };
      }>(url);

      const bookingData = Array.isArray(response.result) ? response.result : [];
      setBookings(bookingData);
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCourses = async () => {
    try {
      const response = await httpServices.getData<Course[]>(
        reqUrl.COURSE_GET_BY_ID_URL
      );
      setCourses(response);
      const selectedCourse = response.reduce((min, item) =>
        item.id < min.id ? item : min
      );
      await setSelectedCourse(selectedCourse.id);
      await fetchBookings();
    } catch (error) {
      console.error("Error fetching courses:", error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await httpServices.getData<{ data: { data: User[] } }>(
        `${reqUrl.USER_SEARCH_URL}?search=${userSearch}`
      );
      setUsers(response.data.data);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  const handleCourseChange = (value: string) => {
    setSelectedCourse(value);
    setCurrentPage(1);
  };

  const handleUserChange = (value: string) => {
    setSelectedUser(value);
    setCurrentPage(1);
  };
  const handleDownloadCSVClick = async () => {
    try {
      const apiurl = `${reqUrl.EXPORT_BOOKING_CSV}`;
      const data: FilterData = {};
      if (selectedCourse) {
        data.course_id = selectedCourse;
      }
      if (selectedUser) {
        data.user_id = selectedUser;
      }
      const response = await httpServices.postData(`${apiurl}`, {
        data: bookings,
      });
      const blob = new Blob([response as BlobPart], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "bookings.csv"); // file name
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserSearchChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setUserSearch(event.target.value);
  };

  const formatDateRange = (dateRangeStr) => {
    // Split by " - "
    const [startStr, endStr] = dateRangeStr.split(" - ");

    // Convert to Date objects
    const startDate = new Date(startStr);
    const endDate = new Date(endStr);

    // Format to mm/dd/yyyy
    const format = (date) => {
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const dd = String(date.getDate()).padStart(2, "0");
      const yyyy = date.getFullYear();
      return `${mm}/${dd}/${yyyy}`;
    };

    return `${format(startDate)} - ${format(endDate)}`;
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const totalPages = Math.ceil(bookings.length / itemsPerPage);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">All Bookings</h1>
      <div className="flex justify-between space-x-4 mb-4">
        <Select onValueChange={handleCourseChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by course" />
          </SelectTrigger>
          <SelectContent>
            {courses.length > 0 ? (
              <>
                <SelectItem value={null}>All Courses</SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.title}
                  </SelectItem>
                ))}{" "}
              </>
            ) : (
              <SelectItem value={null}>No course found</SelectItem>
            )}
          </SelectContent>
        </Select>

        {/* <div className="flex flex-col">
          <Input
            type="text"
            placeholder="Search for user"
            value={userSearch}
            onChange={handleUserSearchChange}
            className="w-[180px]"
          />
          {users.length > 0 && (
            <Select onValueChange={handleUserChange}>
              <SelectTrigger className="w-[180px] mt-2">
                <SelectValue placeholder="Filter by user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Users</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div> */}
        <Button
          onClick={handleDownloadCSVClick}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 font-normal"
        >
          <Plus className="w-4 h-4 mr-2" />
          Export Csv
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Course</TableHead>
            <TableHead>Course Timeline</TableHead>
            <TableHead>Booking Date</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Total Amount</TableHead>
            <TableHead>Paid Amount</TableHead>
            <TableHead>Addons</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
            {bookings.length > 0 ? (
              bookings.map((booking) => (
                <TableRow key={booking.userName}>
                  <TableCell>{booking.userName}</TableCell>
                  <TableCell>{booking.email}</TableCell>
                  <TableCell>{booking.courseTitle}</TableCell>
                  <TableCell>{formatDateRange(booking.courseTimeline)}</TableCell>
                  <TableCell>
                    {new Date(booking.bookingDate).toLocaleDateString("en-US", {
                      month: "2-digit",
                      day: "2-digit",
                      year: "numeric",
                    })}
                  </TableCell>
                  <TableCell>{booking.location}</TableCell>
                  <TableCell>{booking.totalAmount}</TableCell>
                  <TableCell>{booking.paidAmount}</TableCell>
                  <TableCell>{booking.addonType}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  No data found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
      </Table>
      {loading && <p>Loading...</p>}
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              onClick={() => handlePageChange(currentPage - 1)}
              className={
                currentPage === 1 ? "pointer-events-none text-gray-400" : ""
              }
            />
          </PaginationItem>
          {[...Array(totalPages)].map((_, i) => (
            <PaginationItem key={i}>
              <PaginationLink
                href="#"
                onClick={() => handlePageChange(i + 1)}
                isActive={currentPage === i + 1}
              >
                {i + 1}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              href="#"
              onClick={() => handlePageChange(currentPage + 1)}
              className={
                currentPage === totalPages
                  ? "pointer-events-none text-gray-400"
                  : ""
              }
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
};

export default AllBooking;
