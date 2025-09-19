import { z } from 'zod';

export const locationFormSchema = z.object({
  name: z.string().min(1, { message: 'Location name is required.' }),
  landing_info: z.string().min(1, { message: 'Landing info is required.' }),
  local_tips: z.string().min(1, { message: 'Local tips are required.' }),
});

export type LocationFormData = z.infer<typeof locationFormSchema>;
