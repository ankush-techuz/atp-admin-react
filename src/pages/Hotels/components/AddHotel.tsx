import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { httpServices } from '@/shared/services/http.service';
import { HOTEL_ADD_EDIT_URL } from '@/shared/services/reqUrl.service';
import { hotelFormSchema, HotelFormData } from '../schema';

interface HotelData {
  id?: string;
  location_id: number;
  title: string;
  description: string;
  miles_away: number;
}

interface LocationData {
  id: number;
  name: string;
}

interface AddHotelProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData: HotelData | null;
  locations: LocationData[];
}

const AddHotel: React.FC<AddHotelProps> = ({ isOpen, onClose, onSuccess, initialData, locations }) => {
  const { toast } = useToast();

  const form = useForm<HotelFormData>({
    resolver: zodResolver(hotelFormSchema),
    defaultValues: {
      location_id: undefined,
      title: '',
      description: '',
      miles_away: undefined,
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        location_id: initialData.location_id,
        title: initialData.title,
        description: initialData.description,
        miles_away: initialData.miles_away,
      });
    } else {
      form.reset({
        location_id: undefined,
        title: '',
        description: '',
        miles_away: undefined,
      });
    }
  }, [initialData, form]);

  const onSubmit = async (data: HotelFormData) => {
    try {
      if (initialData?.id) {
        const formdata = {
            ...data,
            id: initialData.id
        }
        // Edit existing hotel
        await httpServices.postData(`${HOTEL_ADD_EDIT_URL}`, formdata);
        toast({
          title: 'Hotel updated',
          description: 'Hotel information has been successfully updated.',
          variant: 'success',
        });
      } else {
        // Add new hotel
        await httpServices.postData(HOTEL_ADD_EDIT_URL, data);
        toast({
          title: 'Hotel added',
          description: 'New hotel has been successfully added.',
          variant: 'success',
        });
      }
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const errorMessage = (error as { message?: string })?.message || 'Failed to save hotel.';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white border-gray-200 text-gray-900 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-gray-900 font-normal">{initialData ? 'Edit Hotel' : 'Add Hotel'}</DialogTitle>
          <DialogDescription className="text-gray-600 font-light">
            {initialData ? 'Update hotel information.' : 'Fill in the details to add a new hotel.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-5">
              <FormField
                control={form.control}
                name="location_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Location</FormLabel>
                    <Select onValueChange={(value) => field.onChange(Number(value))} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger className="h-12 text-base border-gray-300 focus:border-primary/50 focus:ring-primary/25">
                          <SelectValue placeholder="Select a location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-white border-gray-200">
                        {locations.map((location) => (
                          <SelectItem key={location.id} value={location.id.toString()}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-sm text-red-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Hotel Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter hotel name"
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
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter hotel description"
                        className="min-h-[80px] text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-sm text-red-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="miles_away"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-medium text-gray-900">Miles Away</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter miles away"
                        className="h-12 text-base text-gray-900 placeholder:text-gray-500 border-gray-300 focus:border-primary/50 focus:ring-primary/25"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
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
                {initialData ? 'Update Hotel' : 'Add Hotel'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AddHotel;
