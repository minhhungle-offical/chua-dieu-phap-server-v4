import { Router } from 'express'
import { checkAuth } from '../../middlewares/checkAuth'
import { validate } from '../../middlewares/validate'
import { getMe, login, resendOtp, updateMe, verifyOtp } from './controller'
import { loginSchema, sendOtpSchema, updateMeSchema, verifyOtpSchema } from './schema'

const authRouter = Router()

// Login (send OTP)
authRouter.post('/login', validate(loginSchema), login)

// Verify OTP
authRouter.post('/verify-otp', validate(verifyOtpSchema), verifyOtp)

// Resend OTP
authRouter.post('/resend-otp', validate(sendOtpSchema), resendOtp)

// Get current user profile (need auth)
authRouter.get('/me', checkAuth, getMe)

// Update current user profile (need auth + validate)
authRouter.put('/me', checkAuth, validate(updateMeSchema), updateMe)

export default authRouter
