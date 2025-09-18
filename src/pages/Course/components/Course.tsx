import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, MoreHorizontal, Edit, Trash2, Plus, CalendarDays, ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { useToast } from '@/hooks/use-toast';
import { FilterDropdown } from '@/components/FilterDropdown';
import { formatDate } from '@/shared/utils/helper';
import { httpServices } from '@/shared/services/http.service';
import { COURSE_TYPE_URL, COURSE_CATEGORY_URL, DELETE_URL } from '@/shared/services/reqUrl.service';
import { Link, useNavigate } from 'react-router-dom';

interface CourseType {
  id: number;
  name: string;
}

interface Category {
  id: number;
  name: string;
}

interface CourseData {
  id: number;
  title: string;
  type: { name: string; };
  cover_image: string;
  category: { name : string; };
  content: string | null;
  about_course: string | null;
  course_features: string | null;
  duration: string;
  total_amount: number;
  deposit_amount: number;
  status: 0 | 1; // 0 = Inactive, 1 = Active
  created_at: string;
}

const CourseManagement = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCourseType, setFilterCourseType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCoursesCount, setTotalCoursesCount] = useState(0); // New state for total count
  const [orderBy, setOrderBy] = useState<'title' | 'course_type' | 'category_id' | 'duration' | 'total_amount' | null>(null);
  const [orderDir, setOrderDir] = useState<'asc' | 'desc'>('asc');
  const [isLoading, setIsLoading] = useState(true);
  const itemsPerPage = 10;
  const { toast } = useToast();
  const [courseTypes, setCourseTypes] = useState<CourseType[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const fetchCourses = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: { [key: string]: string | number } = {
        page: currentPage,
        perPage: itemsPerPage,
      };

      if (searchTerm) {
        params.search = searchTerm;
      }
      if (filterCourseType !== 'all') {
        params.type = filterCourseType;
      }
      if (filterCategory !== 'all') {
        params.category_id = filterCategory;
      }

      const response = await httpServices.getData<{ result: CourseData[]; pagination: { total: number } }>('course/list', params);
      if (Array.isArray(response.result)) {
        setCourses(response.result);
      } else {
        console.error('API response.result is not an array:', response.result);
        setCourses([]);
      }
      setTotalPages(Math.ceil(response.pagination.total / itemsPerPage));
      setTotalCoursesCount(response.pagination.total); // Set total count from API response
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to load course data.";
      toast({
        title: "Error fetching courses",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage, searchTerm, filterCourseType, filterCategory, orderBy, orderDir, toast]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses, currentPage]); // Add currentPage to dependency array

  useEffect(() => {
      setCurrentPage(1);
    }, [searchTerm]);

  const fetchInitialLookupData = useCallback(async () => {
    try {
      const [courseTypesResponse, categoriesResponse] = await Promise.all([
        httpServices.getData<CourseType[]>(COURSE_TYPE_URL),
        httpServices.getData<Category[]>(COURSE_CATEGORY_URL)
      ]);
      setCourseTypes(courseTypesResponse || []);
      setCategories(categoriesResponse || []);
    } catch (error) {
      console.error('Error fetching lookup data:', error);
      toast({
        title: "Error",
        description: "Failed to load course types or categories.",
        variant: "destructive"
      });
    }
  }, [toast]);

  useEffect(() => {
    fetchInitialLookupData();
  }, [fetchInitialLookupData]);

  const courseTypeFilterOptions = useMemo(() => ([{ value: 'all', label: 'All Types' }, ...courseTypes.filter(type => type.name !== "Time Building").map(type => ({ value: type.id.toString(), label: type.name }))]), [courseTypes]);
  const categoryFilterOptions = useMemo(() => ([{ value: 'all', label: 'All Categories' }, ...categories.map(cat => ({ value: cat.id.toString(), label: cat.name }))]), [categories]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterCourseType !== 'all') count++;
    if (filterCategory !== 'all') count++;
    return count;
  }, [filterCourseType, filterCategory]);

  const handleSort = (column: 'title' | 'course_type' | 'category_id' | 'duration' | 'total_amount') => {
    if (orderBy === column) {
      setOrderDir(orderDir === 'asc' ? 'desc' : 'asc');
    } else {
      setOrderBy(column);
      setOrderDir('asc');
    }
    setCurrentPage(1); // Reset to first page on sort change
  };

  const sortedCourses = useMemo(() => {
    const sorted = [...courses];
    if (orderBy) {
      sorted.sort((a, b) => {
        let aValue: string | number | undefined;
        let bValue: string | number | undefined;

        if (orderBy === 'title') {
          aValue = a.title;
          bValue = b.title;
        } else if (orderBy === 'course_type') {
          aValue = a.type.name;
          bValue = b.type.name;
        } else if (orderBy === 'category_id') {
          aValue = a.category.name;
          bValue = b.category.name;
        } else if (orderBy === 'duration') {
          aValue = a.duration;
          bValue = b.duration;
        } else if (orderBy === 'total_amount') {
          aValue = a.total_amount;
          bValue = b.total_amount;
        }

        if (typeof aValue === 'string' && typeof bValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        if (orderDir === 'asc') {
          return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        } else {
          return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
        }
      });
    }
    return sorted;
  }, [courses, orderBy, orderDir]);


  const handleDeleteCourse = async () => {
    if (!selectedCourse) return;
    try {
      await httpServices.deleteData(`${DELETE_URL}`, {
              type: "course",
              id: selectedCourse.id,
            });
      toast({
        title: "Course deleted",
        description: "Course has been successfully deleted.",
        variant: 'success',
      });
      setIsDeleteDialogOpen(false);
      setSelectedCourse(null);
      fetchCourses();
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to delete course.";
      toast({
        title: "Error deleting course",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const handleAddCourseClick = () => {
    navigate('/courses/add');
  };

  const openEditDialog = (course: CourseData) => {
    setSelectedCourse(course);
    navigate(`/courses/add/${course.id}`);
  };

  const openDeleteDialog = (course: CourseData) => {
    setSelectedCourse(course);
    setIsDeleteDialogOpen(true);
  };

  const getCourseTypeDisplay = (typeId: number) => {
    const type = courseTypes.find(t => t.id === typeId);
    return type ? type.name : 'N/A';
  };

  const getCategoryDisplay = (categoryId: number) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : 'N/A';
  };

  const SortableHeader = ({ column, children }: { column: 'title' | 'course_type' | 'category_id' | 'duration' | 'total_amount'; children: React.ReactNode; }) => (
    <button onClick={() => handleSort(column)} className="flex items-center space-x-1 hover:text-gray-900 transition-colors">
      <span>{children}</span>
      {orderBy === column && (orderDir === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
    </button>
  );

  return (
    <div className="min-h-screen">
      <div className="mx-auto px-4 sm:px-6 max-w-[1400px] lg:px-0 py-2">
        {/* Header Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl text-gray-900 font-medium">Courses</h1>
            <p className="text-gray-600 mt-1 font-light text-base">Manage your flight courses and their details</p>
          </div>
          <div className="flex gap-3">
            {/* <Button onClick={() => navigate('/courses/add-ons')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 font-normal">
              <Plus className="w-4 h-4 mr-2" />
              Add-Ons
            </Button>
            <Button onClick={() => navigate('/courses/hotels')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 font-normal">
              <Plus className="w-4 h-4 mr-2" />
              Hotels
            </Button> */}
            <Button onClick={handleAddCourseClick} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 font-normal">
              <Plus className="w-4 h-4 mr-2" />
              Add Course
            </Button>
          </div>
        </motion.div>

        {/* Search and Filters */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }} className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input placeholder="Search courses by title..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500/20" />
          </div>

          <FilterDropdown
            courseTypeValue={filterCourseType}
            onCourseTypeChange={setFilterCourseType}
            courseTypeOptions={courseTypeFilterOptions}
            categoryValue={filterCategory}
            onCategoryChange={setFilterCategory}
            categoryOptions={categoryFilterOptions}
            activeFiltersCount={activeFiltersCount}
          />
        </motion.div>

        {/* Courses Table */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 border-gray-200">
                  <TableHead className="text-gray-700 font-normal py-3">
                    <SortableHeader column="title">Course Title</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="course_type">Course Type</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="category_id">Category</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="duration">Duration</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="total_amount">Amount</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="total_amount">Deposit Amount</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      Loading courses...
                    </TableCell>
                  </TableRow>
                ) : sortedCourses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No courses found.
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedCourses.map((course) => (
                    <TableRow key={course.id} className="border-gray-100 hover:bg-gray-50/50 transition-colors">
                      <TableCell className="py-3">
                        <div className="flex items-center space-x-3">
                          {/* <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-blue-100 text-blue-700 font-normal text-sm">
                              {course.title.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar> */}
                          <div>
                            <p className="text-gray-900 text-sm font-normal">{course.title}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-gray-900 text-sm font-normal">{course.type.name}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-gray-900 text-sm font-normal">{course.category.name}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-gray-900 text-sm font-normal">{course.duration}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-gray-900 text-sm font-normal">${course.total_amount.toFixed(2)}</p>
                      </TableCell>
                      <TableCell>
                      <p className="text-gray-900 text-sm font-normal">${course.deposit_amount.toFixed(2)}</p>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-gray-100">
                              <MoreHorizontal className="h-4 w-4 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white border-gray-200">
                            <DropdownMenuItem onClick={() => openEditDialog(course)} className="hover:bg-gray-50 text-gray-700 cursor-pointer">
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/courses/${course.id}/schedules`)} className="hover:bg-gray-50 text-gray-700 cursor-pointer">
                              <CalendarDays className="mr-2 h-4 w-4" />
                              View Schedules
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openDeleteDialog(course)} className="hover:bg-red-50 text-red-600 focus:text-red-600 cursor-pointer">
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

          {/* Pagination */}
          {totalCoursesCount > 0 && (
            <div className="border-t border-gray-100 px-6 py-4 bg-gray-50/30">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 font-light">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalCoursesCount)} of {totalCoursesCount} courses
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
        </motion.div>

        {/* Delete Course Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent className="bg-white border-gray-200 text-gray-900">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-gray-900 font-normal">Delete Course</AlertDialogTitle>
              <AlertDialogDescription className="text-gray-600 font-light">
                Are you sure you want to delete "{selectedCourse?.title}"? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteCourse} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

export default CourseManagement;
