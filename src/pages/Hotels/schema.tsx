import * as z from 'zod';

export const hotelFormSchema = z.object({
  location_id: z.number({
    required_error: 'Location is required'
  }).min(1, 'Location ID is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  miles_away: z.number({
    required_error: 'Miles Away is required',
    invalid_type_error: 'Miles Away must be a number',
  }).min(0, 'Miles Away must be a non-negative number'),
});

export type HotelFormData = z.infer<typeof hotelFormSchema>;
