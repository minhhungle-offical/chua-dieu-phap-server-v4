import { Schema, model, Document } from 'mongoose'

export type UserRole = 'member' | 'admin' | 'owner'
export type Gender = 'male' | 'female' | 'other'
export type Avatar = {
  url: string
  publicId: string
}

export interface IUser extends Document {
  email: string
  phone?: string
  role: UserRole
  isVerified: boolean

  fullName?: string
  dharmaName?: string
  ordinationDate?: Date
  dateOfBirth?: Date
  gender?: Gender
  address?: string
  notes?: string

  otpExpiresAt?: Date | undefined
  otp?: string | undefined
  loginAttempts: number
  lastLoginAt?: Date

  avatar?: Avatar
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      required: true,
    },
    phone: { type: String, unique: true, sparse: true },
    role: { type: String, enum: ['member', 'admin', 'owner'], default: 'member' },
    isVerified: { type: Boolean, default: false },

    fullName: { type: String, trim: true },
    dharmaName: { type: String, trim: true },
    ordinationDate: { type: Date },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    address: { type: String },
    notes: { type: String },

    otp: { type: String },
    otpExpiresAt: { type: Date },
    loginAttempts: { type: Number, default: 0 },
    lastLoginAt: { type: Date },

    avatar: {
      url: { type: String },
      publicId: { type: String },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

export const User = model<IUser>('User', UserSchema)
