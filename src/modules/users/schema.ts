import { z } from 'zod'

export const createUserSchema = z.object({
  email: z
    .string()
    .nonempty('Email is required')
    .refine((val) => !val || /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(val), {
      message: 'Invalid email format',
    }),
  phone: z.string().optional(),
  role: z.enum(['member', 'admin', 'owner']).default('member'),
  fullName: z.string().min(1, 'Full name is required'),
  dharmaName: z.string().optional(),
  ordinationDate: z.string().optional(), // ISO string, hoặc có thể refine thành date
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
})
export const updateUserSchema = createUserSchema.partial()
