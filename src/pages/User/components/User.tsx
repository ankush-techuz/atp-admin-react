import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, MoreHorizontal, Edit, Trash2, Plus, User, Mail, Phone, Lock, ChevronUp, ChevronDown, EyeOff, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Label } from '@/components/ui/label';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/shared/utils/helper';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { httpServices } from '@/shared/services/http.service';
import { USER_LIST_URL, USER_UPDATE_URL, USER_DELETE_URL } from '@/shared/services/reqUrl.service';
import { Link } from 'react-router-dom'; // Import Link for navigation

const formSchema = z.object({
  full_name: z.string().min(2, 'Full Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  isd_code: z.string().optional(),
  phone_number: z.string().min(10, 'Phone number must be at least 10 digits'),
  role: z.string(), // 1 = admin, 2 = user
  status: z.string(), // 0 = Not Active, 1 = Active
  password: z.string().min(6, 'Password must be at least 6 characters').optional(), // Password can be optional for edit
});

type FormData = z.infer<typeof formSchema>;

interface UserData {
  id: string; // Assuming MongoDB id
  full_name: string;
  email: string;
  isd_code?: string;
  phone_number: string;
  role: string; 
  status: string; 
  createdAt?: string;
  updatedAt?: string;
}

const UserManagement = () => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsersCount, setTotalUsersCount] = useState(0); // New state for total count
  const [orderBy, setOrderBy] = useState<'full_name' | 'email' | 'role' | 'status' | null>(null);
  const [orderDir, setOrderDir] = useState<'asc' | 'desc'>('asc');
  const [isLoading, setIsLoading] = useState(true);
  const itemsPerPage = 10; // Adjusted for demonstration purposes
  const {
    toast
  } = useToast();
  const [formData, setFormData] = useState<Partial<FormData>>({
    full_name: '',
    email: '',
    isd_code: '',
    phone_number: '',
    role: '2',
    status: '1',
    password: ''
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      full_name: '',
      email: '',
      isd_code: '',
      phone_number: '',
      role: '2',
      status: '1',
      password: '',
    },
  });

  const fetchUsers = useCallback(async () => {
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

      const response = await httpServices.getData<{ result: UserData[]; pagination: { total: number } }>(USER_LIST_URL, params);
      setUsers(Array.isArray(response.result) ? response.result : []);
      setTotalPages(Math.ceil(response.pagination.total / itemsPerPage));
      setTotalUsersCount(response.pagination.total); // Set total count from pagination object
      console.log("Total Users Count:", response.pagination.total);
      console.log("Total Pages:", Math.ceil(response.pagination.total / itemsPerPage));
      console.log("Current Page:", currentPage);
      console.info(response);
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to load user data.";
      toast({
        title: "Error fetching users",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage, searchTerm, orderBy, orderDir, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSort = (column: 'full_name' | 'email' | 'role' | 'status') => {
    if (orderBy === column) {
      setOrderDir(orderDir === 'asc' ? 'desc' : 'asc');
    } else {
      setOrderBy(column);
      setOrderDir('asc');
    }
    setCurrentPage(1); // Reset to first page on sort change
  };


  const handleEditUser = async () => {
    if (!selectedUser) return;
    try {
      await httpServices.putData(`${USER_UPDATE_URL}/${selectedUser.id}`, form.getValues());
      toast({
        title: "User updated",
        description: "User information has been successfully updated."
      });
      setIsEditDialogOpen(false);
      setSelectedUser(null);
      setFormData({
        full_name: '',
        email: '',
        isd_code: '',
        phone_number: '',
        role: '2',
        status: '1',
        password: ''
      });
      fetchUsers();
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to update user.";
      toast({
        title: "Error updating user",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };
  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    try {
      await httpServices.deleteData(`${USER_DELETE_URL}/${selectedUser.id}`);
      toast({
        title: "User deleted",
        description: "User has been successfully deleted."
      });
      setIsDeleteDialogOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || "Failed to delete user.";
      toast({
        title: "Error deleting user",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };
  const openEditDialog = (user: UserData) => {
    setSelectedUser(user);
    form.reset({
      full_name: user.full_name,
      email: user.email,
      isd_code: user.isd_code,
      phone_number: user.phone_number,
      role: user.role,
      status: user.status,
      password: ''
    });
    setFormData({
      full_name: '',
      email: '',
      isd_code: '',
      phone_number: '',
      role: '2',
      status: '1',
      password: ''
    });
    setIsEditDialogOpen(true);
  };
  const openDeleteDialog = (user: UserData) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);

  const getRoleDisplay = (role: string) => {
    return role === '1' ? 'User' : 'Admin';
  };

  const getStatusDisplay = (status: string) => {
    return status === '1' ? 'Active' : 'Not Active';
  };

  const getRoleBadgeVariant = (role: string) => {
    return 'bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-blue-400 border-blue-500/30';
  };
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case '1':
        return 'bg-gradient-to-r from-green-500/20 to-lime-500/20 text-green-400 border-green-500/30';
      case '0':
        return 'bg-gradient-to-r from-red-500/20 to-rose-500/20 text-red-400 border-red-400/30';
      default:
        return 'bg-gradient-to-r from-gray-500/20 to-slate-500/20 text-gray-400 border-gray-500/30';
    }
  };
  const getUserInitials = (name: string) => {
    return name.split(' ').map(part => part.charAt(0)).join('').toUpperCase().slice(0, 2);
  };
  const SortableHeader = ({
    column,
    children
  }: {
    column: 'full_name' | 'email' | 'role' | 'status';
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
        
        {/* Header Section - Outside the table */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl text-gray-900 font-medium">Users</h1>
            <p className="text-gray-600 mt-1 font-light text-base">Manage your team members and their access</p>
          </div>
        </div>

        {/* Search and Filters - Outside the table */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input placeholder="Search users by name or email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500/20" />
          </div>
        </div>

        {/* Users Table - Starting from column headers */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          
          {/* Table Content - Starting directly from headers */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 border-gray-200">
                  <TableHead className="text-gray-700 font-normal py-3">
                    <SortableHeader column="full_name">User</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="email">Contact</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="role">Role</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal">
                    <SortableHeader column="status">Status</SortableHeader>
                  </TableHead>
                  <TableHead className="text-gray-700 font-normal text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      Loading users...
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      No users found.
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user, index) => (
                    <TableRow key={user.id} className="border-gray-100 hover:bg-gray-50/50 transition-colors">
                      <TableCell className="py-3">
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-blue-100 text-blue-700 font-normal text-sm">
                              {getUserInitials(user.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-gray-900 text-sm font-normal">{user.full_name}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-gray-900 text-sm font-normal">{user.email}</p>
                          <p className="text-xs text-gray-500 font-normal">{user.isd_code}{user.phone_number}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={getRoleBadgeVariant(user.role)}>
                          {getRoleDisplay(user.role)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={getStatusBadgeVariant(user.status)}>
                          {getStatusDisplay(user.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-gray-100">
                              <MoreHorizontal className="h-4 w-4 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white border-gray-200">
                            {/* <DropdownMenuItem onClick={() => openEditDialog(user)} className="hover:bg-gray-50 text-gray-700 cursor-pointer">
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openDeleteDialog(user)} className="hover:bg-red-50 text-red-600 focus:text-red-600 cursor-pointer">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem> */}
                            <DropdownMenuItem asChild>
                              <Link to={`/bookings?userId=${user.id}`} className="hover:bg-gray-50 text-gray-700 cursor-pointer flex items-center">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-4V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2Z"/><path d="M16 6h-5a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1Z"/></svg>
                                View Bookings
                              </Link>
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
          {totalUsersCount > 0 && (
            <div className="border-t border-gray-100 px-6 py-4 bg-gray-50/30">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600 font-light">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalUsersCount)} of {totalUsersCount} users
                </p>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'hover:bg-gray-100 text-gray-700 cursor-pointer'} />
                    </PaginationItem>
                    {Array.from({
                  length: totalPages
                }, (_, i) => {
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


        {/* Edit User Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="bg-white border-gray-200 text-gray-900 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-gray-900 font-normal">Edit User</DialogTitle>
              <DialogDescription className="text-gray-600 font-light">
                Update user information below.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}> {/* Use Form for edit dialog as well */}
              <form onSubmit={form.handleSubmit(handleEditUser)} className="space-y-6">
                <div className="space-y-5">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-medium text-gray-900">Full Name</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                            <Input 
                              placeholder="Enter full name" 
                              className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" 
                              {...field} 
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-sm text-red-600" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-medium text-gray-900">Email</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                            <Input 
                              type="email" 
                              placeholder="Enter email address" 
                              className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" 
                              {...field} 
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-sm text-red-600" />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="isd_code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-medium text-gray-900">ISD Code</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="+91" 
                              className="h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage className="text-sm text-red-600" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone_number"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel className="text-base font-medium text-gray-900">Phone Number</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                              <Input 
                                placeholder="Enter phone number" 
                                className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" 
                                {...field} 
                              />
                            </div>
                          </FormControl>
                          <FormMessage className="text-sm text-red-600" />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base font-medium text-gray-900">Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                            <Input 
                              type={showEditPassword ? 'text' : 'password'} 
                              placeholder="Enter new password (optional)" 
                              className="pl-11 pr-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" 
                              {...field} 
                            />
                            <button 
                              type="button" 
                              onClick={() => setShowEditPassword(!showEditPassword)} 
                              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors z-10"
                            >
                              {showEditPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage className="text-sm text-red-600" />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-medium text-gray-900">Role</FormLabel>
                          <Select onValueChange={value => field.onChange(parseInt(value))} value={field.value.toString()}>
                            <FormControl>
                              <SelectTrigger className="h-12 text-base border-gray-300 focus:border-primary/50 focus:ring-primary/25">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="bg-white border-gray-200">
                              <SelectItem value="1">Admin</SelectItem>
                              <SelectItem value="2">User</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage className="text-sm text-red-600" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base font-medium text-gray-900">Status</FormLabel>
                          <Select onValueChange={value => field.onChange(parseInt(value))} value={field.value.toString()}>
                            <FormControl>
                              <SelectTrigger className="h-12 text-base border-gray-300 focus:border-primary/50 focus:ring-primary/25">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="bg-white border-gray-200">
                              <SelectItem value="1">Active</SelectItem>
                              <SelectItem value="0">Not Active</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage className="text-sm text-red-600" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <DialogFooter className="pt-6 space-x-3">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsEditDialogOpen(false)} 
                    className="border-gray-300 text-gray-700 hover:bg-gray-50 text-base px-6 py-2.5"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-primary hover:bg-primary/90 text-white text-base px-6 py-2.5"
                  >
                    Update User
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete User Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent className="bg-white border-gray-200 text-gray-900">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-gray-900 font-normal">Delete User</AlertDialogTitle>
              <AlertDialogDescription className="text-gray-600 font-light">
                Are you sure you want to delete {selectedUser?.full_name}? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteUser} className="bg-red-600 hover:bg-red-700">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};
export default UserManagement;
