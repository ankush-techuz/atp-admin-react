import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, BookOpen, Image, Text, Clock, DollarSign, PiggyBank } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { httpServices } from '@/shared/services/http.service';
import { COURSE_CATEGORY_URL, COURSE_TYPE_URL, COURSE_CREATE_URL, COURSE_GET_BY_ID_URL, COURSE_UPDATE_URL } from '@/shared/services/reqUrl.service';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Textarea } from '@/components/ui/textarea';

const imageUrl = import.meta.env.VITE_MINIO_IMAGE_URL;
const formSchema = {
  title: z.string().min(1, { message: "Title is required" })
  .min(8, { message: "Title must be at least 8 characters" })
  .max(45, { message: "Title must be at most 45 characters" }),
  course_type: z.string().min(1, { message: 'Course Type is required' }),
  category_id: z.string().min(1, { message: 'Category is required' }),
  content: z.string().min(1, { message: 'Content is required' }),
  about_course:  z.string().trim().min(1, { message: "About Course is required" })
  .max(500, { message: "About Course must be at most 500 characters" }),
  introduction:  z.string().trim().min(1, { message: "Course Introduction is required" })
  .max(400, { message: "Course Introduction must be at most 400 characters" }),
  course_feature: z.string().min(1, { message: 'Course Features are required' }),
  duration: z.string().min(1, { message: "Duration is required" })
  .min(2, { message: "Duration must be at least 2 characters" }), 
  total_amount: z.string()
    .min(1, { message: 'Total Amount is required' })
    .max(6, { message: 'Total Amount must be at most 6 digit' })
    .regex(/^\d+$/, { message: 'Only numbers are allowed for Total Amount' }),
  deposit_amount: z.string()
    .min(1, { message: 'Deposit Amount is required' })
    .max(6, { message: 'Deposit Amount must be at most 6 digit' })
    .regex(/^\d+$/, { message: 'Only numbers are allowed for Deposit Amount' }),
  cover_image_preview: z.string().optional(),
};

const addSchema = z.object({
  ...formSchema,
  cover_image: z.instanceof(File, { message: "Cover image is required" })
    .refine((file) => file.size <= 5 * 1024 * 1024, "File size must be <= 5MB")
    .refine(
      (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
      "Only JPG, PNG, or WEBP files are allowed"
    ),
}).refine(
  (data) => {
    const total = Number(data.total_amount);
    const deposit = Number(data.deposit_amount);
    if (isNaN(total) || isNaN(deposit)) return true; // skip if invalid already handled
    return deposit < total;
  },
  {
    message: "Deposit amount must be less than Total amount",
    path: ["deposit_amount"], // 👈 error will appear under deposit_amount field
  }
);

// schema for Edit (image optional)
const editSchema = z.object({
  ...formSchema,
  cover_image: z.union([
    z.instanceof(File)
      .refine((file) => file.size <= 5 * 1024 * 1024, "File size must be <= 5MB")
      .refine(
        (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
        "Only JPG, PNG, or WEBP files are allowed"
      ),
    z.string().optional(), // allow no new image
  ]),
}).refine(
  (data) => {
    const total = Number(data.total_amount);
    const deposit = Number(data.deposit_amount);
    if (isNaN(total) || isNaN(deposit)) return true; // skip if invalid already handled
    return deposit < total;
  },
  {
    message: "Deposit amount must be less than Total amount",
    path: ["deposit_amount"], // 👈 error will appear under deposit_amount field
  }
);



type FormData = z.infer<typeof addSchema> | z.infer<typeof editSchema>;

interface CourseType {
  id: number;
  name: string;
  description: string;
  sub_description?: string;
  updated_at?: string;
  created_at?: string;
}

interface Category {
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
  introduction: string | null;
  course_feature: string | null; // New field
  duration: string;
  total_amount: number;
  deposit_amount: number;
}

const AddCourse = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [courseTypes, setCourseTypes] = useState<CourseType[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);


  const form = useForm<FormData>({
    resolver: zodResolver(isEditMode ? editSchema : addSchema),
    defaultValues: {
      title: '',
      course_type: '',
      cover_image: null,
      category_id: '',
      content: '',
      duration: '',
      total_amount: '',
      deposit_amount: '',
      cover_image_preview: '',
      about_course: "",
      introduction: "",
      course_feature: "",
    },
  });

  useEffect(() => {
    const fetchCourseTypes = async () => {
      try {
        const response: CourseType[] = await httpServices.getData(COURSE_TYPE_URL);
        // Filter out 'Time Building' course type
        const filteredTypes = response.filter(type => type.name !== 'Time Building');
        setCourseTypes(filteredTypes);
      } catch (error) {
        console.error('Error fetching course types:', error);
        toast({
          title: "Error",
          description: "Failed to load course types.",
          variant: "destructive"
        });
      }
    };

    const fetchCategories = async () => {
      try {
        const response: Category[] = await httpServices.getData(COURSE_CATEGORY_URL);
        setCategories(response);
      } catch (error) {
        console.error('Error fetching categories:', error);
        toast({
          title: "Error",
          description: "Failed to load categories.",
          variant: "destructive"
        });
      }
    };

    fetchCourseTypes();
    fetchCategories();
  }, [toast]);

  useEffect(() => {
    if (id && courseTypes.length > 0 && categories.length > 0) {
      setIsEditMode(true);
      const fetchCourseData = async () => {
        try {
          const response: CourseData = await httpServices.getData(`${COURSE_GET_BY_ID_URL}?id=${id}`);
          form.reset({
            title: response.title,
            course_type: response.course_type.toString(),
            cover_image: '',
            category_id: response.category_id.toString(),
            content: response.content || "",
            course_feature: response.course_feature || "",
            about_course: response.about_course || "",
            introduction: response.introduction || "",
            duration: response.duration,
            total_amount: response.total_amount.toString(),
            deposit_amount: response.deposit_amount.toString(),
            cover_image_preview: response.cover_image ? imageUrl + response.cover_image : "",
          });
        } catch (error) {
          console.error('Error fetching course data:', error);
          toast({
            title: "Error",
            description: "Failed to load course data for editing.",
            variant: "destructive"
          });
          navigate('/courses');
        }
      };
      fetchCourseData();
    }
  }, [id, form, navigate, toast, courseTypes, categories]);

  const handleCoverImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      form.setValue("cover_image", file, { shouldValidate: true });
      setCoverImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        
        form.setValue('cover_image_preview', reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setCoverImageFile(null);
      form.setValue('cover_image', null, { shouldValidate: true }); // Clear the value if no file is selected
      form.setValue('cover_image_preview', '');
    }
  };

  const onSubmit = async (values: FormData) => {
    try {
      const formData = new FormData();
      formData.append('title', values.title);
      formData.append('course_type', String(parseInt(values.course_type)));
      formData.append('category_id', String(parseInt(values.category_id)));
      formData.append('content', values.content);
      formData.append('about_course', values.about_course || '');
      formData.append('introduction', values.introduction || '');      
      formData.append('course_feature', values.course_feature || '');
      formData.append('duration', values.duration);
      formData.append('total_amount', String(parseFloat(values.total_amount)));
      formData.append('deposit_amount', String(parseFloat(values.deposit_amount)));

      // Append the file if it exists
      if (coverImageFile) {
        formData.append('cover_image', coverImageFile); // name must match backend field name
      }
      const headers = {
        'Content-Type': 'multipart/form-data', // if you're sending a file
      }
      if (isEditMode && id) {
        formData.append('id', id);
        await httpServices.postData(`${COURSE_CREATE_URL}`, formData, headers);
        toast({
          title: "Course Updated",
          description: "Course has been successfully updated.",
          variant: 'success',
        });
      } else {
        await httpServices.postData(COURSE_CREATE_URL, formData, headers);
        toast({
          title: "Course Added",
          description: "New course has been successfully added.",
          variant: 'success',
        });
      }
      navigate('/courses');
    } catch (error) {
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} course:`, error);
      toast({
        title: "Error",
        description: `Failed to ${isEditMode ? 'update' : 'add'} course.`,
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto px-4 sm:px-6 max-w-[1400px] lg:px-0 py-2">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5, delay: 0.1 }} 
          className="flex items-center gap-4 mb-6"
        >
          <Link to="/courses">
            <Button variant="ghost" size="icon" className="text-gray-700 hover:bg-gray-100">
              <ChevronLeft className="w-6 h-6" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl text-gray-900 font-medium">{isEditMode ? 'Edit Course' : 'Add New Course'}</h1>
            <p className="text-gray-600 mt-1 font-light text-base">{isEditMode ? 'Update the course details' : 'Fill in the details to create a new course'}</p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5, delay: 0.15 }} 
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8"
        >
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-900">Course Title</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <BookOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                          <Input placeholder="Enter course title" {...field} className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="course_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-900">Course Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base border-gray-300 focus:border-primary/50 focus:ring-primary/25">
                            <SelectValue placeholder="Select a course type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white border-gray-200">
                          {courseTypes
                            .filter(type => type.name !== 'Time Building')
                            .map(type => (
                              <SelectItem key={type.id} value={type.id.toString()}>
                                {type.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="cover_image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Cover Image</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Image className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                        <Input 
                          type="file" 
                          accept="image/*" 
                          onChange={handleCoverImageChange} 
                          className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" 
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                    {/* {coverImageFile && (
                      <p className="text-sm text-gray-500 mt-1">Selected file: {coverImageFile.name}</p>
                    )}
                    {isEditMode && form.watch('cover_image') && !coverImageFile && (
                      <div className="mt-2">
                        <img src={form.watch('cover_image')} alt="Current Cover" className="max-w-[200px] h-auto rounded-md" />
                      </div>
                    )} */}
                      {/* For preview, use the preview URL or base64 */}
                      {form.watch('cover_image_preview') && (
                        <div className="mt-2">
                          <img src={form.watch('cover_image_preview')} alt="Preview" className="max-w-[200px] h-auto rounded-md" />
                        </div>
                      )}
                      {/* Show existing image in edit mode */}
                      {isEditMode && form.watch('cover_image') && !coverImageFile && (
                        <div className="mt-2">
                          <img src={imageUrl + form.watch('cover_image')} alt="Current Cover" className="max-w-[200px] h-auto rounded-md" />
                        </div>
                      )}
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Content</FormLabel>
                    <FormControl>
                      <ReactQuill
                        theme="snow"
                        value={field.value || ''}
                        onChange={field.onChange}
                        ref={field.ref}
                        className="bg-white rounded-md border border-gray-300 focus-within:border-primary/50 focus-within:ring-primary/25"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="about_course"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">About Course</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter a brief description about the course"
                        {...field}
                        className="min-h-[100px] text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="introduction"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Course Introduction</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter a course introduction"
                        {...field}
                        className="min-h-[100px] text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="course_feature"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Course Features</FormLabel>
                    <FormControl>
                      <ReactQuill
                        theme="snow"
                        value={field.value || ''}
                        onChange={field.onChange}
                        ref={field.ref}
                        modules={{
                          toolbar: [
                            [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                          ],
                        }}
                        formats={['list']}
                        className="bg-white rounded-md border border-gray-300 focus-within:border-primary/50 focus-within:ring-primary/25"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="duration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-900">Duration</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                          <Input placeholder="e.g., 8 weeks, 3 months" {...field} className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="total_amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-900">Total Amount</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                          <Input type="text" placeholder="Enter total amount" {...field} className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="deposit_amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-900">Deposit Amount</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <PiggyBank className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 z-10" />
                          <Input type="text" placeholder="Enter deposit amount" {...field} className="pl-11 h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-900">Category</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 text-base border-gray-300 focus:border-primary/50 focus:ring-primary/25">
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white border-gray-200">
                          {categories.map(cat => (
                            <SelectItem key={cat.id} value={cat.id.toString()}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button variant="outline" type="button" onClick={() => navigate('/courses')} className="border-gray-300 text-gray-700 hover:bg-gray-50 text-base px-6 py-2.5">
                  Cancel
                </Button>
                <Button type="submit" className="bg-primary hover:bg-primary/90 text-white text-base px-6 py-2.5">
                  {isEditMode ? 'Update Course' : 'Add Course'}
                </Button>
              </div>
            </form>
          </Form>
        </motion.div>
      </div>
    </div>
  );
};

export default AddCourse;
