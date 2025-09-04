import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, MoreHorizontal, Edit, Trash2, Plus, ChevronUp, ChevronDown, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { useToast } from '@/hooks/use-toast';
import { httpServices } from '@/shared/services/http.service';
import { BOOKING_LIST_URL } from '@/shared/services/reqUrl.service';
import { Link, useLocation } from 'react-router-dom';

interface BookingData {
  id: number;
  status: 'confirmed' | 'pending' | 'cancelled';
  flexible_month: string | null;
  schedule: {
    id: number;
    start_date: string;
    end_date: string;
    course: {
      id: number;
      title: string;
      cover_image: string;
      deposit_amount: number;
      category: {
        id: number;
        name: string;
      };
    };
    location: {
      id: number;
      name: string;
    };
  } | null;
  addOn: {
    id: number;
    hours: number;
    total_amount: number;
    description: string;
    course_type: number;
  } | null;
  user: {
    id: number;
    full_name: string;
    email: string;
  };
  course: {
    id: number;
    title: string;
    cover_image: string;
    deposit_amount: number;
    category: {
      id: number;
      name: string;
    };
  } | null;
  location: {
    id: number;
    name: string;
  } | null;
  payment: {
    transaction_date: string;
    payment_method: string;
    payment_amount: number;
    checkout_success_id: string;
    charged_success_id: string;
    receipt_url: string;
  };
}

const BookingManagement = () => {
  const [bookings, setBookings] = useState<BookingData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<'payment.transaction_date' | 'payment.payment_amount' | 'status' | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const itemsPerPage = 10;
  const { toast } = useToast();
  const location = useLocation();
  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const userIdFromUrl = queryParams.get('userId');

interface FetchBookingsParams {
  page: number;
  perPage: number;
  search?: string;
  status?: string;
  user_id?: string;
}

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: FetchBookingsParams = {
        page: currentPage,
        perPage: itemsPerPage,
      };

      if (searchTerm) {
        params.search = searchTerm; // Assuming API supports search for course_name
      }
      if (userIdFromUrl) {
        params.user_id = userIdFromUrl;
      }

      const response = await httpServices.getData<{ result: BookingData[]; pagination: { total: number } }>(BOOKING_LIST_URL, params);
      setBookings(response.result);
      const totalCount = response.pagination.total;
      // setTotalPages(Math.ceil(totalCount / itemsPerPage)); // This is already handled by useMemo for filteredBookings.length
    } catch (error: unknown) {
      let errorMessage = "Failed to load booking data.";
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      toast({
        title: "Error fetching bookings",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage, searchTerm, userIdFromUrl, toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleSort = (column: 'payment.transaction_date' | 'payment.payment_amount' | 'status') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const filteredBookings = useMemo(() => {
    const sorted = [...bookings];
    if (sortBy) {
      sorted.sort((a, b) => {
        let aValue: number | string;
        let bValue: number | string;

        if (sortBy === 'payment.transaction_date') {
          aValue = new Date(a.payment.transaction_date).getTime();
          bValue = new Date(b.payment.transaction_date).getTime();
        } else if (sortBy === 'payment.payment_amount') {
          aValue = a.payment.payment_amount;
          bValue = b.payment.payment_amount;
        } else {
          aValue = a[sortBy];
          bValue = b[sortBy];
        }

        if (typeof aValue === 'string' && typeof bValue === 'string') {
          aValue = (aValue as string).toLowerCase();
          bValue = (bValue as string).toLowerCase();
        }

        if (sortOrder === 'asc') {
          return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        } else {
          return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
        }
      });
    }
    return sorted;
  }, [bookings, sortBy, sortOrder]);

  const paginatedBookings = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredBookings.slice(startIndex, endIndex);
  }, [filteredBookings, currentPage, itemsPerPage]);

  const totalPages = useMemo(() => {
    return Math.ceil(filteredBookings.length / itemsPerPage);
  }, [filteredBookings, itemsPerPage]);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-700 border-green-200 font-normal text-xs';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200 font-normal text-xs';
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-200 font-normal text-xs';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200 font-normal text-xs';
    }
  };

  const getPaymentAmount = (booking: BookingData) => {
    if (booking.payment?.payment_amount) {
      return booking.payment.payment_amount.toFixed(2);
    }

    if (booking.status === 'pending') {
      let calculatedAmount = 0;

      if (booking.course) {
        calculatedAmount = booking.course.deposit_amount;
      } else if (booking.schedule) {
        calculatedAmount = booking.schedule.course.deposit_amount;
      }

      if (booking.addOn) {
        calculatedAmount += booking.addOn.total_amount;
      }
      return calculatedAmount.toFixed(2);
    }

    return '0.00';
  };

  const SortableHeader = ({
    column,
    children
  }: {
    column: 'payment.transaction_date' | 'payment.payment_amount' | 'status';
    children: React.ReactNode;
  }) => (
    <button onClick={() => handleSort(column)} className="flex items-center space-x-1 hover:text-gray-900 transition-colors">
      <span>{children}</span>
      {sortBy === column && (sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
    </button>
  );

  return (
    <div className="min-h-screen">
      <div className="mx-auto px-4 sm:px-6 max-w-[1400px] lg:px-0 py-2">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className='flex items-center'>
            <Link to="/users">
                <Button variant="ghost" size="icon" className="text-gray-700 hover:bg-gray-100">
                  <ChevronLeft className="w-6 h-6" />
                </Button>
              </Link>
            <h1 className="text-3xl text-gray-900 font-medium">Bookings</h1>
            {/* <p className="text-gray-600 mt-1 font-light text-base">Manage all user bookings</p> */}
          </div>
          {/* Add Booking button if needed */}
          {/* <Button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 font-normal">
            <Plus className="w-4 h-4 mr-2" />
            Add Booking
          </Button> */}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }} className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input placeholder="Search bookings by course name..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500/20" />
          </div>
          
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 border-gray-200">
                  <TableHead className="text-gray-700 font-normal py-3">Course Name</TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="payment.transaction_date">Booking Date</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="payment.payment_amount">Amount</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="status">Status</SortableHeader>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      Loading bookings...
                    </TableCell>
                  </TableRow>
                ) : paginatedBookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      No bookings found.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedBookings.map((booking) => (
                    <TableRow key={booking.id} className="border-gray-100 hover:bg-gray-50/50 transition-colors">
                      <TableCell className="py-3 text-sm font-normal text-gray-900">{booking?.course?.title || booking.schedule?.course?.title || (booking?.addOn?.course_type == 2 ? 'Time Building' : '-') ||'-'}</TableCell>
                      <TableCell className="py-3 text-sm font-normal text-gray-900">{booking?.payment?.transaction_date && new Date(booking?.payment?.transaction_date).toLocaleDateString() || '-'}</TableCell>
                      <TableCell className="py-3 text-sm font-normal text-gray-900">${getPaymentAmount(booking)}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={getStatusBadgeVariant(booking.status)}>
                          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="border-t border-gray-100 px-6 py-4 bg-gray-50/30">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 font-light">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredBookings.length)} of {filteredBookings.length} bookings
                </p>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'} />
                    </PaginationItem>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const pageNumber = i + 1;
                      return (
                        <PaginationItem key={pageNumber}>
                          <PaginationLink onClick={() => setCurrentPage(pageNumber)} isActive={currentPage === pageNumber} className={currentPage === pageNumber ? 'bg-blue-600 text-white hover:bg-blue-700' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'}>
                            {pageNumber}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    })}
                    <PaginationItem>
                      <PaginationNext onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'} />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default BookingManagement;
