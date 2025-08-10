import { Request, Response } from 'express'
import { IUser, User } from '../../models/User'
import { sendError } from '../../utils/sendError'
import cloudinary, { uploadToCloudinary } from '../../configs/cloudinary'

// ===== Create new user =====
export const createUser = async (req: Request, res: Response) => {
  try {
    const user = new User(req.body as IUser)
    await user.save()
    return res.status(201).json({ success: true, data: user })
  } catch (err: any) {
    return sendError(res, 400, 'Tạo người dùng không thành công: ' + err.message)
  }
}

// ===== Get all users with pagination and filters =====
export const getUsers = async (req: Request, res: Response) => {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1)
    const limit = Math.max(parseInt(req.query.limit as string) || 10, 1)
    const skip = (page - 1) * limit

    const filters: Record<string, any> = {}
    if (req.query.role) filters.role = req.query.role
    if (req.query.isVerified) filters.isVerified = req.query.isVerified === 'true'
    if (req.query.fullName) filters.fullName = new RegExp(req.query.fullName as string, 'i')
    if (req.query.email) filters.email = new RegExp(req.query.email as string, 'i')

    const [users, total] = await Promise.all([
      User.find(filters).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filters),
    ])

    return res.json({
      success: true,
      data: {
        data: users,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    })
  } catch (err: any) {
    return sendError(res, 500, 'Lấy danh sách người dùng thất bại: ' + err.message)
  }
}

// ===== Get single user by ID =====
export const getUserById = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')
    return res.json({ success: true, data: user })
  } catch (err: any) {
    return sendError(res, 500, 'Lấy thông tin người dùng thất bại: ' + err.message)
  }
}

// ===== Update user by ID =====
export const updateUser = async (req: Request, res: Response) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body as Partial<IUser>, {
      new: true,
      runValidators: true,
    })

    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')
    return res.json({ success: true, data: user })
  } catch (err: any) {
    return sendError(res, 400, 'Cập nhật người dùng thất bại: ' + err.message)
  }
}

// ===== Delete user by ID =====
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')
    return res.json({ success: true, message: 'Xóa người dùng thành công' })
  } catch (err: any) {
    return sendError(res, 500, 'Xóa người dùng thất bại: ' + err.message)
  }
}

// ===== Upload user avatar =====
export const uploadAvatar = async (req: Request, res: Response) => {
  try {
    const { id: userId } = req.params

    if (!req.file) return sendError(res, 400, 'Không có file được tải lên')

    const user = await User.findById(userId)
    if (!user) return sendError(res, 404, 'Người dùng không tồn tại')

    const { url, publicId } = await uploadToCloudinary(req.file.buffer, 'avatars', true)

    // Remove old avatar from Cloudinary if exists
    if (user.avatar?.publicId) {
      await cloudinary.uploader.destroy(user.avatar.publicId).catch(() => null) // ignore errors
    }

    user.avatar = { url, publicId }
    await user.save()

    return res.json({ success: true, data: user })
  } catch (err: any) {
    return sendError(res, 500, 'Tải ảnh đại diện thất bại: ' + err.message)
  }
}
