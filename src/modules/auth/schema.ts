import { z } from 'zod'

const emailSchema = z
  .string()
  .nonempty('Email is required')
  .refine((val) => !val || /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(val), {
    message: 'Invalid email format',
  })

export const loginSchema = z.object({
  email: emailSchema,
})

export const sendOtpSchema = z.object({
  email: emailSchema,
})

export const verifyOtpSchema = z.object({
  email: emailSchema,
  otp: z.string().length(6, 'OTP phải đủ 6 ký tự'),
})

export const updateMeSchema = z.object({
  phone: z.string().optional(),
  fullName: z.string().min(1, 'Full name is required'),
  dharmaName: z.string().optional(),
  ordinationDate: z.preprocess(
    (val) => (typeof val === 'string' ? new Date(val) : val),
    z.date().optional(),
  ),
  dateOfBirth: z.preprocess(
    (val) => (typeof val === 'string' ? new Date(val) : val),
    z.date().optional(),
  ),
  gender: z.enum(['male', 'female', 'other']).optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
})
