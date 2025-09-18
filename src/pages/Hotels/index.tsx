import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, MoreHorizontal, Edit, Trash2, Plus, ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { useToast } from '@/hooks/use-toast';
import { httpServices } from '@/shared/services/http.service';
import { HOTEL_LIST_URL, HOTEL_ADD_EDIT_URL, COURSE_LOCATION_URL, DELETE_URL } from '@/shared/services/reqUrl.service';
import AddHotel from './components/AddHotel'; // Import the AddHotel component

interface HotelData {
  id: string;
  location_id: number;
  location: {
    id: number;
    name: string;
  }; // Assuming the API will return location name
  title: string;
  description: string;
  miles_away: number;
  createdAt?: string;
  updatedAt?: string;
}

interface LocationData {
  id: number;
  name: string;
}

const Hotels = () => {
  const [hotels, setHotels] = useState<HotelData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddEditDialogOpen, setIsAddEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState<HotelData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalHotelsCount, setTotalHotelsCount] = useState(0);
  const [orderBy, setOrderBy] = useState<'title' | 'location_name' | 'miles_away' | null>(null);
  const [orderDir, setOrderDir] = useState<'asc' | 'desc'>('asc');
  const [isLoading, setIsLoading] = useState(true);
  const [locations, setLocations] = useState<LocationData[]>([]);
  const itemsPerPage = 10;
  const { toast } = useToast();

  const fetchHotels = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: { [key: string]: string | number | boolean } = {
        page: currentPage,
        perPage: itemsPerPage,
      };

      if (searchTerm) {
        params.search = searchTerm;
      }
      if (orderBy) {
        params.orderBy = orderBy;
        params.orderDir = orderDir;
      }

      const response = await httpServices.getData<{ result: HotelData[]; pagination: { total: number } }>(HOTEL_LIST_URL, params);
      setHotels(Array.isArray(response.result) ? response.result : []);
      setTotalPages(Math.ceil(response.pagination.total / itemsPerPage));
      setTotalHotelsCount(response.pagination.total);
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to load hotel data.";
      toast({
        title: "Error fetching hotels",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage, searchTerm, orderBy, orderDir, toast]);

  const fetchLocations = useCallback(async () => {
    try {
      const response = await httpServices.getData<LocationData[]>(COURSE_LOCATION_URL);
      setLocations(Array.isArray(response) ? response : []);
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to load locations.";
      toast({
        title: "Error fetching locations",
        description: errorMessage,
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    fetchHotels();
    fetchLocations();
  }, [fetchHotels, fetchLocations]);

  const handleSort = (column: 'title' | 'location_name' | 'miles_away') => {
    if (orderBy === column) {
      setOrderDir(orderDir === 'asc' ? 'desc' : 'asc');
    } else {
      setOrderBy(column);
      setOrderDir('asc');
    }
    setCurrentPage(1);
  };

  const openAddDialog = () => {
    setSelectedHotel(null);
    setIsAddEditDialogOpen(true);
  };

  const openEditDialog = (hotel: HotelData) => {
    setSelectedHotel(hotel);
    setIsAddEditDialogOpen(true);
  };

  const handleDeleteHotel = async () => {
    if (!selectedHotel) return;
    try {
      await httpServices.deleteData(`${DELETE_URL}`, {
              type: "hotel",
              id: selectedHotel.id,
            });
      toast({
        title: "Hotel deleted",
        description: "Hotel has been successfully deleted.",
        variant: "success",
      });
      setIsDeleteDialogOpen(false);
      setSelectedHotel(null);
      fetchHotels();
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to delete hotel.";
      toast({
        title: "Error deleting hotel",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const SortableHeader = ({
    column,
    children
  }: {
    column: 'title' | 'location_name' | 'miles_away';
    children: React.ReactNode;
  }) => (
    <button onClick={() => handleSort(column)} className="flex items-center space-x-1 hover:text-gray-900 transition-colors">
      <span>{children}</span>
      {orderBy === column && (orderDir === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
    </button>
  );

  return (
    <div className="min-h-screen">
      <div className="mx-auto px-4 sm:px-6 max-w-[1400px] lg:px-0 py-2">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl text-gray-900 font-medium">Hotels</h1>
            <p className="text-gray-600 mt-1 font-light text-base">Manage hotel listings</p>
          </div>
          <Button onClick={openAddDialog} className="bg-primary hover:bg-primary/90 text-white text-base px-6 py-2.5">
            <Plus className="mr-2 h-4 w-4" /> Add Hotel
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search hotels by title or description..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500/20"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 border-gray-200">
                  <TableHead className="text-gray-700 font-normal py-3">
                    <SortableHeader column="title">Hotel Name</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">Description</TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="location_name">Location</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="miles_away">Miles Away</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      Loading hotels...
                    </TableCell>
                  </TableRow>
                ) : hotels.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      No hotels found.
                    </TableCell>
                  </TableRow>
                ) : (
                  hotels.map((hotel) => (
                    <TableRow key={hotel.id} className="border-gray-100 hover:bg-gray-50/50 transition-colors">
                      <TableCell className="py-3">{hotel.title}</TableCell>
                      <TableCell>{hotel.description}</TableCell>
                      <TableCell>{hotel.location.name}</TableCell>
                      <TableCell>{hotel.miles_away}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-gray-100">
                              <MoreHorizontal className="h-4 w-4 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white border-gray-200">
                            <DropdownMenuItem onClick={() => openEditDialog(hotel)} className="hover:bg-gray-50 text-gray-700 cursor-pointer">
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedHotel(hotel); setIsDeleteDialogOpen(true); }} className="hover:bg-red-50 text-red-600 focus:text-red-600 cursor-pointer">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalHotelsCount > 0 && (
            <div className="border-t border-gray-100 px-6 py-4 bg-gray-50/30">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 font-light">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalHotelsCount)} of {totalHotelsCount} hotels
                </p>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'} />
                    </PaginationItem>
                    {Array.from({ length: totalPages }, (_, i) => {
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
        </div>

        <AddHotel
          isOpen={isAddEditDialogOpen}
          onClose={() => setIsAddEditDialogOpen(false)}
          onSuccess={fetchHotels}
          initialData={selectedHotel}
          locations={locations}
        />

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent className="bg-white border-gray-200 text-gray-900">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-gray-900 font-normal">Delete Hotel</AlertDialogTitle>
              <AlertDialogDescription className="text-gray-600 font-light">
                Are you sure you want to delete "{selectedHotel?.title}"? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteHotel} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

export default Hotels;
