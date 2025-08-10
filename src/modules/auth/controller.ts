// src/modules/auth/controller.ts
import { NextFunction, Request, Response } from 'express'
import { IUser, User } from '../../models/User'
import { sendError } from '../../utils/sendError'
import { sendOtpEmail } from '../../utils/sendOtp'
import { generateToken, JwtPayload } from '../../utils/token'
import { ZodError } from 'zod'

const OTP_EXPIRATION_MS = 5 * 60 * 1000 // 5 phút
const MAX_RESEND = 3

// Generate a 6-digit numeric OTP code
function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// ===== Login: send OTP to user email =====
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body
    if (!email) return sendError(res, 400, 'Vui lòng cung cấp email')

    const user = await User.findOne({ email })
    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')

    // If OTP still valid, prevent sending new one
    // if (user.otpExpiresAt && user.otpExpiresAt.getTime() > Date.now()) {
    //   return sendError(res, 429, 'OTP đã được gửi, vui lòng đợi 5 phút để thử lại')
    // }

    // Generate new OTP and save expiry
    const otp = generateOtp()
    user.otp = otp
    user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRATION_MS)
    user.loginAttempts = 0
    await user.save()

    // Send OTP email
    await sendOtpEmail(email, otp)

    return res.json({ success: true, message: 'Mã OTP đã được gửi tới email của bạn' })
  } catch (error: any) {
    console.error('Login error:', error)
    next(error)
  }
}

// ===== Verify OTP and generate JWT token =====
export const verifyOtp = async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body
    if (!email || !otp) return sendError(res, 400, 'Vui lòng cung cấp đầy đủ email và mã OTP')

    const user = await User.findOne({ email })
    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')

    // Check OTP expiration and validity
    if (!user.otp || !user.otpExpiresAt || user.otpExpiresAt.getTime() < Date.now()) {
      return sendError(res, 400, 'Mã OTP đã hết hạn hoặc chưa được gửi')
    }

    if (user.otp !== otp) {
      user.loginAttempts = (user.loginAttempts || 0) + 1
      await user.save()
      return sendError(res, 400, 'Mã OTP không đúng, vui lòng thử lại')
    }

    // OTP valid, reset OTP fields and update user status
    user.otp = undefined
    user.otpExpiresAt = undefined
    user.loginAttempts = 0
    user.isVerified = true
    user.lastLoginAt = new Date()

    await user.save()

    // Generate JWT token
    const payload: JwtPayload = {
      email: user.email,
      role: user.role,
      userId: user._id as string,
      fullName: user.fullName as string,
    }
    const token = await generateToken(payload)

    return res.json({
      success: true,
      message: 'Xác thực thành công',
      data: {
        ...payload,
        token,
      },
    })
  } catch (error: any) {
    console.error('Verify OTP error:', error)
    return sendError(res, 500, 'Lỗi máy chủ, vui lòng thử lại sau')
  }
}

// ===== Resend OTP with resend limit check =====
export const resendOtp = async (req: Request, res: Response) => {
  try {
    const { email } = req.body
    if (!email) return sendError(res, 400, 'Vui lòng cung cấp email')

    const user = await User.findOne({ email })
    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')

    // OTP expired or not set, cannot resend
    if (!user.otpExpiresAt || user.otpExpiresAt.getTime() < Date.now()) {
      return sendError(res, 400, 'Mã OTP đã hết hạn, vui lòng gửi yêu cầu đăng nhập mới')
    }

    // Check resend limit
    if ((user.loginAttempts || 0) >= MAX_RESEND) {
      return sendError(res, 429, 'Bạn đã đạt giới hạn gửi lại mã OTP, vui lòng thử lại sau')
    }

    // Generate and save new OTP and increment resend count
    const otp = generateOtp()
    user.otp = otp
    user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRATION_MS)
    user.loginAttempts = (user.loginAttempts || 0) + 1

    await user.save()

    await sendOtpEmail(email, otp)

    return res.json({ success: true, message: 'Mã OTP đã được gửi lại tới email của bạn' })
  } catch (error: any) {
    console.error('Resend OTP error:', error)
    return sendError(res, 500, 'Lỗi máy chủ, vui lòng thử lại sau')
  }
}

// ===== Get current logged-in user info =====
export const getMe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId
    if (!userId) return sendError(res, 401, 'Chưa đăng nhập')

    const user = await User.findById(userId).select('-otp -otpExpiresAt -loginAttempts')
    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')

    return res.json({ success: true, data: user })
  } catch (err: any) {
    console.error(err)
    return sendError(res, 500, 'Lỗi server')
  }
}

// ===== Update current logged-in user info =====
export const updateMe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId
    if (!userId) return sendError(res, 401, 'Chưa đăng nhập')

    const validatedData = req.body

    const updatedUser = await User.findByIdAndUpdate(userId, validatedData, {
      new: true,
      runValidators: true,
      select: '-otp -otpExpiresAt -loginAttempts',
    })

    if (!updatedUser) return sendError(res, 404, 'Người dùng không tồn tại')

    return res.json({ success: true, data: updatedUser })
  } catch (err: any) {
    if (err instanceof ZodError) {
      return sendError(res, 400, err.issues.map((e) => e.message).join(', '))
    }
    console.error(err)
    return sendError(res, 500, 'Lỗi server')
  }
}
