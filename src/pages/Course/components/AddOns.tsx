import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { PlusCircledIcon, Pencil1Icon, TrashIcon } from "@radix-ui/react-icons";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { httpServices } from "@/shared/services/http.service";
import {
  COURSE_ADDON_CREATE_URL,
  COURSE_ADDON_LIST_URL,
  COURSE_TYPE_URL,
  DELETE_URL,
} from "@/shared/services/reqUrl.service";
import { APP_ROUTES } from "@/shared/utils/enums";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ChevronLeft } from "lucide-react";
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

interface AddOn {
  id?: number;
  hours: string;
  total_amount: string;
  discount_amount: string;
  description: string;
  course_type?: string;
}

interface CourseType {
  id: number;
  name: string;
}

const addOnFormSchema = z
  .object({
    hours: z.string().min(1, "Hours is required"),
    total_amount: z.string().min(1, "Total Amount is required"),
    discount_amount: z.string().optional(),
    description: z
      .string()
      .min(1, "Description is required")
      .max(150, "Description must be at most 150 characters"),
    course_type: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const hours = Number(data.hours);
    if (isNaN(hours)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hours"],
        message: "Hours must be a number",
      });
    } else {
      if (hours < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["hours"],
          message: "Hours must be at least 1",
        });
      }
      if (hours > 99) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["hours"],
          message: "Hours must be at most 99",
        });
      }
    }

    const totalAmount = Number(data.total_amount);
    if (isNaN(totalAmount)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["total_amount"],
        message: "Total Amount must be a number",
      });
    } else {
      if (totalAmount < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["total_amount"],
          message: "Total Amount must be at least 1",
        });
      }
      if (totalAmount > 999999) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["total_amount"],
          message: "Total Amount must be at most 999999",
        });
      }
    }

    if (data.discount_amount) {
      const discountAmount = Number(data.discount_amount);
      if (isNaN(discountAmount)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["discount_amount"],
          message: "Discount Amount must be a number",
        });
      } else {
        if (discountAmount < 1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["discount_amount"],
            message: "Discount Amount must be at least 1",
          });
        }
        if (discountAmount > 999999) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["discount_amount"],
            message: "Discount Amount must be at most 999999",
          });
        }
        if (discountAmount >= totalAmount) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["discount_amount"],
            message: "Discount Amount must be less than Total Amount",
          });
        }
      }
    }
  });

type AddOnFormValues = z.infer<typeof addOnFormSchema>;

const AddOns = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [addOns, setAddOns] = useState<AddOn[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentAddOn, setCurrentAddOn] = useState<AddOn | null>(null);

  const addOnForm = useForm<AddOnFormValues>({
    resolver: zodResolver(addOnFormSchema),
    defaultValues: {
      hours: "",
      total_amount: "",
      discount_amount: "",
      description: "",
      course_type: "",
    },
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAddOnsCount, setTotalAddOnsCount] = useState(0); // New state for total count
  const itemsPerPage = 10; // Assuming 10 items per page for pagination
  const [courseTypes, setCourseTypes] = useState<CourseType[]>([]); // State for course types

  const fetchInitialData = useCallback(
    async (page: number) => {
      try {
        const [courseTypesResponse] = await Promise.all([
          httpServices.getData<CourseType[]>(COURSE_TYPE_URL),
        ]);
        setCourseTypes(courseTypesResponse || []);

        const addOnsResponse = await httpServices.getData<{
          result: AddOn[];
          pagination: { total: number };
        }>(`${COURSE_ADDON_LIST_URL}?page=${page}&perPage=${itemsPerPage}`);
        const fetchedAddOns = Array.isArray(addOnsResponse.result)
          ? addOnsResponse.result
          : [];
        setAddOns(fetchedAddOns);
        setTotalPages(
          Math.ceil(addOnsResponse.pagination.total / itemsPerPage)
        );
        setTotalAddOnsCount(addOnsResponse.pagination.total); // Set total count from API response
      } catch (error) {
        console.error("Error fetching initial data:", error);
        toast({
          title: "Error",
          description: "Failed to fetch initial data.",
          variant: "destructive",
        });
      }
    },
    [itemsPerPage, toast]
  );

  useEffect(() => {
    fetchInitialData(currentPage);
  }, [currentPage, fetchInitialData]);

  const handleCourseTypeChange = (checked: boolean, courseTypeId: string) => {
    addOnForm.setValue("course_type", checked ? courseTypeId : "");
  };

  const handleAddAddOn = () => {
    setCurrentAddOn(null);
    addOnForm.reset({
      hours: "",
      total_amount: "",
      discount_amount: "",
      description: "",
      course_type: "",
    });
    setIsDialogOpen(true);
  };

  const handleEditAddOn = (addOn: AddOn) => {
    setCurrentAddOn(addOn);
    addOnForm.reset({
      hours: String(addOn.hours),
      total_amount: String(addOn.total_amount),
      discount_amount: addOn.discount_amount
        ? String(addOn.discount_amount)
        : "",
      description: addOn.description,
      course_type: addOn.course_type ? String(addOn.course_type) : "",
    });
    setIsDialogOpen(true);
  };

  const handleDeleteAddOn = async (id: number) => {
    try {
      await httpServices.deleteData(`${DELETE_URL}`, {
        type: "addon",
        id: id,
      });
      toast({
        title: "Success",
        description: "Add-on deleted successfully.",
        variant: "success",
      });
      fetchInitialData(currentPage);
    } catch (error) {
      console.error("Error deleting add-on:", error);
      toast({
        title: "Error",
        description: "Failed to delete add-on.",
        variant: "destructive",
      });
    }
  };

  const onSubmit = async (values: AddOnFormValues) => {
    try {
      console.info(values);
      const payload = {
        ...values,
        hours: Number(values.hours),
        total_amount: Number(values.total_amount),
        discount_amount: values.discount_amount
          ? Number(values.discount_amount)
          : undefined,
        id: currentAddOn?.id, // Include ID if in edit mode
      };
      if (!payload.course_type) {
        delete payload.course_type;
      }

      if (currentAddOn) {
        await httpServices.postData(`${COURSE_ADDON_CREATE_URL}`, payload);
        toast({
          title: "Success",
          description: "Add-on updated successfully.",
          variant: "success",
        });
      } else {
        await httpServices.postData(COURSE_ADDON_CREATE_URL, payload);
        toast({
          title: "Success",
          description: "Add-on created successfully.",
          variant: "success",
        });
      }
      setCurrentPage(1);
      setIsDialogOpen(false);
      fetchInitialData(currentPage);
    } catch (error) {
      console.error("Error saving add-on:", error);
      toast({
        title: "Error",
        description: "Failed to save add-on.",
        variant: "destructive",
      });
    }
  };

  const truncateText = (text: string, maxLength: number) => {
    if (!text) return "";
    return text.length > maxLength
      ? text.substring(0, maxLength) + "..."
      : text;
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          {/* <Link to="/courses">
            <Button variant="ghost" size="icon" className="text-gray-700 hover:bg-gray-100">
              <ChevronLeft className="w-6 h-6" />
            </Button>
          </Link> */}
          <h1 className="text-3xl font-bold">Add-Ons</h1>
        </div>
        <Button onClick={handleAddAddOn}>
          <PlusCircledIcon className="mr-2 h-4 w-4" /> Add New
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Hours</TableHead>
              <TableHead>Total Amount</TableHead>
              <TableHead>Discount Amount</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Course Type</TableHead>{" "}
              {/* Added Course Type column */}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {addOns.length > 0 ? (
              addOns.map((addOn) => (
                <TableRow key={addOn.id}>
                  <TableCell>{addOn.hours}</TableCell>
                  <TableCell>{addOn.total_amount}</TableCell>
                  <TableCell>{addOn.discount_amount}</TableCell>
                  <TableCell>{truncateText(addOn.description, 50)}</TableCell>
                  <TableCell>
                    {courseTypes.find(
                      (type) => Number(type.id) === Number(addOn.course_type)
                    )?.name || "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEditAddOn(addOn)}
                    >
                      <Pencil1Icon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteAddOn(addOn.id!)}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  {" "}
                  {/* Updated colspan to 5 */}
                  No add-ons found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalAddOnsCount > 0 && (
        <div className="border-t border-gray-100 px-6 py-4 bg-gray-50/30">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600 font-light">
              Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
              {Math.min(currentPage * itemsPerPage, totalAddOnsCount)} of{" "}
              {totalAddOnsCount} add-ons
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
              {currentAddOn ? "Edit Add-On" : "Add New Add-On"}
            </DialogTitle>
            <DialogDescription>
              {currentAddOn
                ? "Edit the details of the add-on."
                : "Fill in the details for the new add-on."}
            </DialogDescription>
          </DialogHeader>
          <Form {...addOnForm}>
            <form
              onSubmit={addOnForm.handleSubmit(onSubmit)}
              className="grid gap-4 py-4"
            >
              <FormField
                control={addOnForm.control}
                name="hours"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="hours"
                      className="text-right text-gray-900"
                    >
                      Hours
                    </FormLabel>
                    <div className="col-span-3">
                      <FormControl>
                        <Input
                          id="hours"
                          type="number"
                          placeholder="Add Hours"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={addOnForm.control}
                name="total_amount"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="total_amount"
                      className="text-right text-gray-900"
                    >
                      Total Amount
                    </FormLabel>
                    <div className="col-span-3">
                      <FormControl>
                        <Input
                          id="total_amount"
                          type="number"
                          placeholder="Add Total Amount"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={addOnForm.control}
                name="discount_amount"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="discount_amount"
                      className="text-right text-gray-900"
                    >
                      Discount Amount
                    </FormLabel>
                    <div className="col-span-3">
                      <FormControl>
                        <Input
                          id="discount_amount"
                          type="number"
                          placeholder="Add Discount Amount"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={addOnForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="description"
                      className="text-right text-gray-900"
                    >
                      Description
                    </FormLabel>
                    <div className="col-span-3">
                      <FormControl>
                        <Textarea id="description" {...field} />
                      </FormControl>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={addOnForm.control}
                name="course_type"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center gap-4">
                    <FormLabel
                      htmlFor="course_type"
                      className="text-right text-gray-900"
                    >
                      Course Type
                    </FormLabel>
                    <div className="col-span-3 flex items-center space-x-2">
                      {courseTypes
                        .filter(
                          (type) =>
                            type.name.trim().toLowerCase() === "time building"
                        )
                        .map((type) => (
                          <div
                            key={type.id}
                            className="flex items-center space-x-2"
                          >
                            <Checkbox
                              id={`course_type_${type.id}`}
                              checked={Number(field.value) === type.id}
                              onCheckedChange={(checked) =>
                                handleCourseTypeChange(
                                  checked as boolean,
                                  type.id.toString()
                                )
                              }
                            />
                            <Label htmlFor={`course_type_${type.id}`}>
                              {type.name}
                            </Label>
                          </div>
                        ))}
                    </div>
                    <FormMessage />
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
    </div>
  );
};

export default AddOns;
