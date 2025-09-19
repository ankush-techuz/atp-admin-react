import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { httpServices } from '@/shared/services/http.service';
import { LOCATION_ADD_EDIT_URL } from '@/shared/services/reqUrl.service';
import { locationFormSchema, LocationFormData } from '../schema';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

interface LocationData {
  id?: string;
  name: string;
  landing_info: string;
  local_tips: string;
}

interface EditLocationProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData: LocationData | null;
}

const EditLocation: React.FC<EditLocationProps> = ({ isOpen, onClose, onSuccess, initialData }) => {
  const { toast } = useToast();

  const form = useForm<LocationFormData>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: {
      name: '',
      landing_info: '',
      local_tips: '',
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        name: initialData.name,
        landing_info: initialData.landing_info,
        local_tips: initialData.local_tips,
      });
    } else {
      form.reset({
        name: '',
        landing_info: '',
        local_tips: '',
      });
    }
  }, [initialData, form]);

  const onSubmit = async (data: LocationFormData) => {
    try {
      if (initialData?.id) {
        const formdata = {
            ...data,
            id: initialData.id
        }
        // Edit existing location
        await httpServices.postData(`${LOCATION_ADD_EDIT_URL}`, formdata);
        toast({
          title: 'Location updated',
          description: 'Location information has been successfully updated.',
          variant: 'success',
        });
      } else {
        // Add new location
        await httpServices.postData(LOCATION_ADD_EDIT_URL, data);
        toast({
          title: 'Location added',
          description: 'New location has been successfully added.',
          variant: 'success',
        });
      }
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || 'Failed to save location.';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const quillModules = {
    toolbar: [
      [{ 'header': [1, 2, false] }],
      ['bold', 'italic', 'underline', 'strike', 'blockquote'],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }, { 'indent': '-1' }, { 'indent': '+1' }],
      ['link', 'image'],
      ['clean']
    ],
  };

  const quillFormats = [
    'header',
    'bold', 'italic', 'underline', 'strike', 'blockquote',
    'list', 'bullet', 'indent',
    'link', 'image'
  ];

  const quillModulesLocalTips = {
    toolbar: [
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      ['clean']
    ],
  };

  const quillFormatsLocalTips = [
    'list', 'bullet'
  ];


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white border-gray-200 text-gray-900 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-gray-900 font-normal">{initialData ? 'Edit Location' : 'Add Location'}</DialogTitle>
          <DialogDescription className="text-gray-600 font-light">
            {initialData ? 'Update location information.' : 'Fill in the details to add a new location.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-5">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Location Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter location name"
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
                name="landing_info"                
                render={({ field }) => (
                  <FormItem className="pb-7">
                    <FormLabel className="text-base font-medium text-gray-900">Landing Info</FormLabel>
                    <FormControl>
                      <div className="h-40 mb-10">
                        <ReactQuill
                          theme="snow"
                          value={field.value}
                          onChange={field.onChange}
                          modules={quillModules}
                          formats={quillFormats}
                          className="h-full"
                        />
                      </div>
                    </FormControl>
                    <FormMessage className="text-sm text-red-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="local_tips"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Local Tips</FormLabel>
                    <FormControl>
                      <div className="h-48 mb-10">
                        <ReactQuill
                          theme="snow"
                          value={field.value}
                          onChange={field.onChange}
                          modules={quillModulesLocalTips}
                          formats={quillFormatsLocalTips}
                          className="h-full"
                        />
                      </div>
                    </FormControl>
                    <FormMessage className="text-sm text-red-600" />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-6 space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="border-gray-300 text-gray-700 hover:bg-gray-50 text-base px-6 py-2.5"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary/90 text-white text-base px-6 py-2.5"
              >
                {initialData ? 'Update Location' : 'Add Location'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default EditLocation;
